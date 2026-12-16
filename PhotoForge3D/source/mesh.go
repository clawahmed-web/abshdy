package main

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"math"
	"os"
	"path/filepath"
	"strings"
)

type Vec struct{ X, Y, Z float64 }

func (a Vec) add(b Vec) Vec     { return Vec{a.X + b.X, a.Y + b.Y, a.Z + b.Z} }
func (a Vec) sub(b Vec) Vec     { return Vec{a.X - b.X, a.Y - b.Y, a.Z - b.Z} }
func (a Vec) mul(s float64) Vec { return Vec{a.X * s, a.Y * s, a.Z * s} }
func (a Vec) dot(b Vec) float64 { return a.X*b.X + a.Y*b.Y + a.Z*b.Z }
func (a Vec) cross(b Vec) Vec   { return Vec{a.Y*b.Z - a.Z*b.Y, a.Z*b.X - a.X*b.Z, a.X*b.Y - a.Y*b.X} }
func (a Vec) norm() Vec {
	l := math.Sqrt(a.dot(a))
	if l < 1e-10 {
		return Vec{}
	}
	return a.mul(1 / l)
}

type RGB struct{ R, G, B uint8 }
type Triangle struct {
	A, B, C int
	Color   RGB
}
type Mesh struct {
	Modifiers       []Modifier `json:",omitempty"`
	V               []Vec
	F               []Triangle
	UV              []FaceUV         `json:",omitempty"`
	Textures        [][]byte         `json:",omitempty"`
	Layers          []PhotoLayer     `json:",omitempty"`
	EstimateMissing bool             `json:",omitempty"`
	Surface         *SurfaceMaterial `json:",omitempty"`
}
type UVPoint struct{ U, V float64 }
type FaceUV struct {
	Texture int
	Points  [3]UVPoint
}

type Angle struct {
	Name       string
	Yaw, Pitch float64
}

var angles = []Angle{{"Front", 0, 0}, {"Right", 90, 0}, {"Back", 180, 0}, {"Left", 270, 0}, {"Top", 0, 90}, {"Bottom", 0, -90}, {"Front-right", 45, 0}, {"Back-right", 135, 0}, {"Back-left", 225, 0}, {"Front-left", 315, 0}, {"High front", 0, 45}}

func basis(yaw, pitch float64) (right, up, out Vec) {
	a, b := yaw*math.Pi/180, pitch*math.Pi/180
	right = Vec{math.Cos(a), math.Sin(a), 0}
	out = Vec{math.Sin(a) * math.Cos(b), -math.Cos(a) * math.Cos(b), math.Sin(b)}
	up = out.cross(right)
	return
}

type Ref struct {
	Name   string
	Angle  Angle
	W, H   int
	Pixels []RGB
	Mask   []bool
	Source string
}

func LoadRef(path string, angle Angle) (Ref, error) {
	f, e := os.Open(path)
	if e != nil {
		return Ref{}, e
	}
	defer f.Close()
	im, _, e := image.Decode(f)
	if e != nil {
		return Ref{}, e
	}
	return MakeRef(im, filepath.Base(path), path, angle)
}
func MakeRef(im image.Image, name, path string, a Angle) (Ref, error) {
	b := im.Bounds()
	w, h := b.Dx(), b.Dy()
	if w < 4 || h < 4 {
		return Ref{}, errors.New("image too small")
	}
	if w > 1024 || h > 1024 {
		s := 1024.0 / float64(max(w, h))
		w, h = max(1, int(float64(w)*s)), max(1, int(float64(h)*s))
	}
	px := make([]RGB, w*h)
	alpha := make([]bool, w*h)
	hasAlpha := false
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			r, g, bl, al := im.At(b.Min.X+x*b.Dx()/w, b.Min.Y+y*b.Dy()/h).RGBA()
			i := y*w + x
			if al < 32768 {
				hasAlpha = true
				continue
			}
			alpha[i] = true
			px[i] = RGB{uint8(r * 65535 / al >> 8), uint8(g * 65535 / al >> 8), uint8(bl * 65535 / al >> 8)}
		}
	}
	mask := make([]bool, w*h)
	if hasAlpha {
		copy(mask, alpha)
	} else {
		corners := []RGB{px[0], px[w-1], px[(h-1)*w], px[w*h-1]}
		dist := func(a, b RGB) int {
			r, g, bl := int(a.R)-int(b.R), int(a.G)-int(b.G), int(a.B)-int(b.B)
			return r*r + g*g + bl*bl
		}
		seen := make([]bool, w*h)
		q := make([]int, 0, w*h)
		push := func(i int) {
			if i < 0 || i >= len(px) || seen[i] {
				return
			}
			for _, c := range corners {
				if dist(px[i], c) < 42*42 {
					seen[i] = true
					q = append(q, i)
					break
				}
			}
		}
		for x := 0; x < w; x++ {
			push(x)
			push((h-1)*w + x)
		}
		for y := 0; y < h; y++ {
			push(y * w)
			push(y*w + w - 1)
		}
		for j := 0; j < len(q); j++ {
			i := q[j]
			x, y := i%w, i/w
			if x > 0 {
				push(i - 1)
			}
			if x < w-1 {
				push(i + 1)
			}
			if y > 0 {
				push(i - w)
			}
			if y < h-1 {
				push(i + w)
			}
		}
		for i := range mask {
			mask[i] = !seen[i]
		}
	}
	x0, y0, x1, y1, count := w, h, -1, -1, 0
	for i, v := range mask {
		if v {
			x, y := i%w, i/w
			x0 = min(x0, x)
			x1 = max(x1, x)
			y0 = min(y0, y)
			y1 = max(y1, y)
			count++
		}
	}
	if count < 16 || count > int(float64(w*h)*.995) {
		return Ref{}, errors.New("No usable silhouette. Use a transparent PNG or plain contrasting background.")
	}
	// Tight crop, centered into square with a small margin. Equal apparent subject scale per view.
	cw, ch := x1-x0+1, y1-y0+1
	size := max(cw, ch) + max(4, max(cw, ch)/12)
	out := Ref{Name: name, Angle: a, W: size, H: size, Pixels: make([]RGB, size*size), Mask: make([]bool, size*size), Source: path}
	ox, oy := (size-cw)/2, (size-ch)/2
	for y := 0; y < ch; y++ {
		for x := 0; x < cw; x++ {
			i := (y+y0)*w + x + x0
			j := (y+oy)*size + x + ox
			out.Mask[j] = mask[i]
			out.Pixels[j] = px[i]
		}
	}
	return out, nil
}
func (r Ref) sample(p Vec) (bool, RGB) {
	right, up, _ := basis(r.Angle.Yaw, r.Angle.Pitch)
	u, v := p.dot(right), p.dot(up)
	x, y := int(math.Floor((u+1)*.5*float64(r.W))), int(math.Floor((1-v)*.5*float64(r.H)))
	if x < 0 || y < 0 || x >= r.W || y >= r.H {
		return false, RGB{}
	}
	i := y*r.W + x
	return r.Mask[i], r.Pixels[i]
}
func Generate(refs []Ref, n int) (Mesh, error) {
	if len(refs) == 0 {
		return Mesh{}, errors.New("add at least one reference image")
	}
	if n < 12 || n > 96 {
		return Mesh{}, errors.New("resolution must be 12–96")
	}
	size := n * n * n
	occ := make([]bool, size)
	at := func(x, y, z int) int { return (z*n+y)*n + x }
	step := 2 / float64(n)
	center := func(x, y, z int) Vec {
		return Vec{-1 + (float64(x)+.5)*step, -1 + (float64(y)+.5)*step, -1 + (float64(z)+.5)*step}
	}
	// One image cannot determine hidden geometry: taper the depth towards silhouette edges.
	var singleOut Vec
	if len(refs) == 1 {
		_, _, singleOut = basis(refs[0].Angle.Yaw, refs[0].Angle.Pitch)
	}
	count := 0
	for z := 0; z < n; z++ {
		for y := 0; y < n; y++ {
			for x := 0; x < n; x++ {
				p := center(x, y, z)
				ok := true
				for _, r := range refs {
					v, _ := r.sample(p)
					if !v {
						ok = false
						break
					}
				}
				if ok && len(refs) == 1 {
					d := math.Abs(p.dot(singleOut))
					if d > .36 {
						ok = false
					} else {
						r, u, _ := basis(refs[0].Angle.Yaw, refs[0].Angle.Pitch)
						margin := d * d * .48
						for _, off := range []Vec{r.mul(margin), r.mul(-margin), u.mul(margin), u.mul(-margin)} {
							if hit, _ := refs[0].sample(p.add(off)); !hit {
								ok = false
								break
							}
						}
					}
				}
				if ok {
					occ[at(x, y, z)] = true
					count++
				}
			}
		}
	}
	if count == 0 {
		return Mesh{}, errors.New("No common volume. Check image angle assignments and framing.")
	}
	m := Mesh{}
	vertices := map[[3]int]int{}
	vi := func(x, y, z int) int {
		k := [3]int{x, y, z}
		if i, ok := vertices[k]; ok {
			return i
		}
		i := len(m.V)
		vertices[k] = i
		m.V = append(m.V, Vec{-1 + float64(x)*step, -1 + float64(y)*step, -1 + float64(z)*step})
		return i
	}
	dirs := [][3]int{{-1, 0, 0}, {1, 0, 0}, {0, -1, 0}, {0, 1, 0}, {0, 0, -1}, {0, 0, 1}}
	corners := [][4][3]int{{{0, 0, 0}, {0, 0, 1}, {0, 1, 1}, {0, 1, 0}}, {{1, 0, 0}, {1, 1, 0}, {1, 1, 1}, {1, 0, 1}}, {{0, 0, 0}, {1, 0, 0}, {1, 0, 1}, {0, 0, 1}}, {{0, 1, 0}, {0, 1, 1}, {1, 1, 1}, {1, 1, 0}}, {{0, 0, 0}, {0, 1, 0}, {1, 1, 0}, {1, 0, 0}}, {{0, 0, 1}, {1, 0, 1}, {1, 1, 1}, {0, 1, 1}}}
	for z := 0; z < n; z++ {
		for y := 0; y < n; y++ {
			for x := 0; x < n; x++ {
				if !occ[at(x, y, z)] {
					continue
				}
				for f, d := range dirs {
					nx, ny, nz := x+d[0], y+d[1], z+d[2]
					if nx >= 0 && ny >= 0 && nz >= 0 && nx < n && ny < n && nz < n && occ[at(nx, ny, nz)] {
						continue
					}
					normal := Vec{float64(d[0]), float64(d[1]), float64(d[2])}
					p := center(x, y, z)
					color := RGB{170, 175, 187}
					best := -2.0
					for _, r := range refs {
						_, _, out := basis(r.Angle.Yaw, r.Angle.Pitch)
						score := out.dot(normal)
						if hit, c := r.sample(p); hit && score > best {
							color = c
							best = score
						}
					}
					var a [4]int
					for i, c := range corners[f] {
						a[i] = vi(x+c[0], y+c[1], z+c[2])
					}
					m.F = append(m.F, Triangle{a[0], a[1], a[2], color}, Triangle{a[0], a[2], a[3], color})
				}
			}
		}
	}
	return m, nil
}
func (m Mesh) Clone() Mesh {
	return Mesh{Modifiers: append([]Modifier(nil), m.Modifiers...), V: append([]Vec(nil), m.V...), F: append([]Triangle(nil), m.F...), UV: append([]FaceUV(nil), m.UV...), Textures: append([][]byte(nil), m.Textures...), Layers: cloneLayers(m.Layers), EstimateMissing: m.EstimateMissing, Surface: m.Surface.clone()}
}
func (m *Mesh) Smooth() {
	adj := make([][]int, len(m.V))
	for _, f := range m.F {
		for _, p := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
			adj[p[0]] = append(adj[p[0]], p[1])
			adj[p[1]] = append(adj[p[1]], p[0])
		}
	}
	v := append([]Vec(nil), m.V...)
	for i, a := range adj {
		if len(a) == 0 {
			continue
		}
		s := Vec{}
		for _, j := range a {
			s = s.add(v[j])
		}
		m.V[i] = v[i].mul(.55).add(s.mul(.45 / float64(len(a))))
	}
}
func (m *Mesh) Transform(offset Vec, scale float64, rot float64) {
	a := rot * math.Pi / 180
	c, s := math.Cos(a), math.Sin(a)
	for i, v := range m.V {
		v = v.mul(scale)
		m.V[i] = Vec{v.X*c - v.Y*s, v.X*s + v.Y*c, v.Z}.add(offset)
	}
}
func Export(m Mesh, path string) error {
	if len(m.F) == 0 {
		return errors.New("generate a mesh first")
	}
	switch strings.ToLower(filepath.Ext(path)) {
	case ".obj":
		return exportOBJ(m, path)
	case ".stl":
		return exportSTL(m, path)
	case ".glb":
		if len(m.UV) == len(m.F) && len(m.Textures) > 0 {
			return exportTexturedGLB(m, path)
		}
		return exportGLB(m, path)
	default:
		return errors.New("use .obj, .stl or .glb")
	}
}
func exportOBJ(m Mesh, path string) error {
	f, e := os.Create(path)
	if e != nil {
		return e
	}
	defer f.Close()
	w := bufio.NewWriter(f)
	fmt.Fprintln(w, "# PhotoForge 3D; geometry only\no PhotoMesh")
	for _, v := range m.V {
		fmt.Fprintf(w, "v %.7f %.7f %.7f\n", v.X, v.Y, v.Z)
	}
	for _, t := range m.F {
		fmt.Fprintf(w, "f %d %d %d\n", t.A+1, t.B+1, t.C+1)
	}
	return w.Flush()
}
func exportSTL(m Mesh, path string) error {
	f, e := os.Create(path)
	if e != nil {
		return e
	}
	defer f.Close()
	w := bufio.NewWriter(f)
	var header [80]byte
	copy(header[:], "PhotoForge 3D")
	w.Write(header[:])
	binary.Write(w, binary.LittleEndian, uint32(len(m.F)))
	for _, t := range m.F {
		a, b, c := m.V[t.A], m.V[t.B], m.V[t.C]
		n := b.sub(a).cross(c.sub(a)).norm()
		for _, v := range []Vec{n, a, b, c} {
			binary.Write(w, binary.LittleEndian, [3]float32{float32(v.X), float32(v.Y), float32(v.Z)})
		}
		binary.Write(w, binary.LittleEndian, uint16(0))
	}
	return w.Flush()
}
func exportGLB(m Mesh, path string) error { // Non-indexed triangles retain per-face photo colors.
	var buf strings.Builder
	write := func(x float32) { binary.Write(&buf, binary.LittleEndian, x) }
	lo, hi := Vec{math.Inf(1), math.Inf(1), math.Inf(1)}, Vec{math.Inf(-1), math.Inf(-1), math.Inf(-1)}
	for _, f := range m.F {
		for _, i := range []int{f.A, f.B, f.C} {
			v := m.V[i]
			v = Vec{v.X, v.Z, -v.Y}
			lo = Vec{math.Min(lo.X, v.X), math.Min(lo.Y, v.Y), math.Min(lo.Z, v.Z)}
			hi = Vec{math.Max(hi.X, v.X), math.Max(hi.Y, v.Y), math.Max(hi.Z, v.Z)}
			write(float32(v.X))
			write(float32(v.Y))
			write(float32(v.Z))
		}
	}
	posLen := buf.Len()
	for _, f := range m.F {
		for range 3 {
			write(float32(f.Color.R) / 255)
			write(float32(f.Color.G) / 255)
			write(float32(f.Color.B) / 255)
		}
	}
	bin := []byte(buf.String())
	n := len(m.F) * 3
	doc := map[string]any{"asset": map[string]any{"version": "2.0", "generator": "PhotoForge 3D"}, "scene": 0, "scenes": []any{map[string]any{"nodes": []int{0}}}, "nodes": []any{map[string]any{"mesh": 0}}, "meshes": []any{map[string]any{"primitives": []any{map[string]any{"attributes": map[string]int{"POSITION": 0, "COLOR_0": 1}, "mode": 4}}}}, "buffers": []any{map[string]any{"byteLength": len(bin)}}, "bufferViews": []any{map[string]any{"buffer": 0, "byteOffset": 0, "byteLength": posLen, "target": 34962}, map[string]any{"buffer": 0, "byteOffset": posLen, "byteLength": len(bin) - posLen, "target": 34962}}, "accessors": []any{map[string]any{"bufferView": 0, "componentType": 5126, "count": n, "type": "VEC3", "min": []float64{lo.X, lo.Y, lo.Z}, "max": []float64{hi.X, hi.Y, hi.Z}}, map[string]any{"bufferView": 1, "componentType": 5126, "count": n, "type": "VEC3"}}}
	j, e := json.Marshal(doc)
	if e != nil {
		return e
	}
	for len(j)%4 != 0 {
		j = append(j, ' ')
	}
	f, e := os.Create(path)
	if e != nil {
		return e
	}
	defer f.Close()
	w := bufio.NewWriter(f)
	for _, v := range []uint32{0x46546c67, 2, uint32(12 + 8 + len(j) + 8 + len(bin)), uint32(len(j)), 0x4e4f534a} {
		binary.Write(w, binary.LittleEndian, v)
	}
	w.Write(j)
	binary.Write(w, binary.LittleEndian, uint32(len(bin)))
	binary.Write(w, binary.LittleEndian, uint32(0x004e4942))
	w.Write(bin)
	return w.Flush()
}

var _ io.Writer = (*strings.Builder)(nil)
