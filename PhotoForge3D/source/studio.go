package main

import (
	"bytes"
	"errors"
	"image"
	"image/color"
	"image/png"
	"math"
)

type projectionView struct {
	r, u, o        Vec
	x0, x1, y0, y1 float64
	width, height  int
	pixels         []RGB
	texture        []byte
}

func clamp01(x float64) float64 { return math.Max(0, math.Min(1, x)) }
func makeProjection(m Mesh, ref Ref) (projectionView, error) {
	var p projectionView
	if ref.W < 2 || ref.H < 2 || len(ref.Pixels) != ref.W*ref.H || len(ref.Mask) != len(ref.Pixels) {
		return p, errors.New("Invalid reference")
	}
	// Crop subject and extend foreground colors into background by nearest-neighbor flood fill.
	x0, y0, x1, y1 := ref.W, ref.H, -1, -1
	for i, b := range ref.Mask {
		if b {
			x, y := i%ref.W, i/ref.W
			x0 = min(x0, x)
			x1 = max(x1, x)
			y0 = min(y0, y)
			y1 = max(y1, y)
		}
	}
	if x1 <= x0 || y1 <= y0 {
		return p, errors.New("No usable foreground in reference")
	}
	p.width, p.height = x1-x0+1, y1-y0+1
	n := p.width * p.height
	p.pixels = make([]RGB, n)
	seen := make([]bool, n)
	q := make([]int, 0, n)
	for y := 0; y < p.height; y++ {
		for x := 0; x < p.width; x++ {
			i, j := y*p.width+x, (y+y0)*ref.W+x+x0
			if ref.Mask[j] {
				p.pixels[i] = ref.Pixels[j]
				seen[i] = true
				q = append(q, i)
			}
		}
	}
	for k := 0; k < len(q); k++ {
		i := q[k]
		x, y := i%p.width, i/p.width
		for _, d := range [][2]int{{-1, 0}, {1, 0}, {0, -1}, {0, 1}} {
			xx, yy := x+d[0], y+d[1]
			if xx < 0 || xx >= p.width || yy < 0 || yy >= p.height {
				continue
			}
			j := yy*p.width + xx
			if !seen[j] {
				seen[j] = true
				p.pixels[j] = p.pixels[i]
				q = append(q, j)
			}
		}
	}
	im := image.NewNRGBA(image.Rect(0, 0, p.width, p.height))
	for i, c := range p.pixels {
		im.SetNRGBA(i%p.width, i/p.width, color.NRGBA{c.R, c.G, c.B, 255})
	}
	var b bytes.Buffer
	if err := png.Encode(&b, im); err != nil {
		return p, err
	}
	p.texture = b.Bytes()
	p.r, p.u, p.o = basis(ref.Angle.Yaw, ref.Angle.Pitch)
	p.x0, p.y0 = math.Inf(1), math.Inf(1)
	p.x1, p.y1 = math.Inf(-1), math.Inf(-1)
	for _, v := range m.V {
		x, y := v.dot(p.r), v.dot(p.u)
		p.x0 = math.Min(p.x0, x)
		p.x1 = math.Max(p.x1, x)
		p.y0 = math.Min(p.y0, y)
		p.y1 = math.Max(p.y1, y)
	}
	return p, nil
}
func (p projectionView) uv(v Vec) UVPoint {
	return UVPoint{clamp01((v.dot(p.r) - p.x0) / math.Max(1e-9, p.x1-p.x0)), clamp01((v.dot(p.u) - p.y0) / math.Max(1e-9, p.y1-p.y0))}
}
func (p projectionView) color(uv UVPoint) RGB {
	x := min(p.width-1, int(uv.U*float64(p.width)))
	y := min(p.height-1, int((1-uv.V)*float64(p.height)))
	return p.pixels[y*p.width+x]
}

// Project references without changing any vertex or face indices. Missing angles reuse the closest projection; not neural texture synthesis.
func ProjectColors(m Mesh, refs []Ref) (Mesh, int, error) {
	if e := validateAI(m); e != nil {
		return m, 0, e
	}
	if len(refs) == 0 {
		return m, 0, errors.New("Add reference photos first")
	}
	views := []projectionView{}
	for _, ref := range refs {
		p, e := makeProjection(m, ref)
		if e == nil {
			views = append(views, p)
		}
	}
	if len(views) == 0 {
		return m, 0, errors.New("No usable reference photos")
	}
	out := m.Clone()
	out.Textures = nil
	out.UV = make([]FaceUV, len(m.F))
	for _, p := range views {
		out.Textures = append(out.Textures, p.texture)
	}
	unseen := 0
	for i, f := range m.F {
		a, b, c := m.V[f.A], m.V[f.B], m.V[f.C]
		n := b.sub(a).cross(c.sub(a)).norm()
		best := -2.
		k := 0
		for j, p := range views {
			s := n.dot(p.o)
			if s > best {
				best = s
				k = j
			}
		}
		if best < .12 {
			unseen++
		}
		p := views[k]
		uv := [3]UVPoint{p.uv(a), p.uv(b), p.uv(c)}
		out.UV[i] = FaceUV{k, uv}
		out.F[i].Color = p.color(p.uv(a.add(b).add(c).mul(1. / 3)))
	}
	return out, unseen, nil
}
func (m *Mesh) Sculpt(center Vec, radius, strength float64, tool string) {
	if radius <= 0 || len(m.V) == 0 {
		return
	}
	ns := smoothNormals(*m)
	old := append([]Vec(nil), m.V...)
	adj := make([][]int, len(old))
	if tool == "smooth" {
		for _, f := range m.F {
			for _, e := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
				adj[e[0]] = append(adj[e[0]], e[1])
				adj[e[1]] = append(adj[e[1]], e[0])
			}
		}
	}
	for i, v := range old {
		d := math.Sqrt(v.sub(center).dot(v.sub(center))) / radius
		if d >= 1 {
			continue
		}
		w := (1 - d*d) * (1 - d*d) * strength
		switch tool {
		case "inflate":
			m.V[i] = v.add(ns[i].mul(w))
		case "deflate":
			m.V[i] = v.sub(ns[i].mul(w))
		case "smooth":
			if len(adj[i]) > 0 {
				avg := Vec{}
				for _, j := range adj[i] {
					avg = avg.add(old[j])
				}
				m.V[i] = v.add(avg.mul(1 / float64(len(adj[i]))).sub(v).mul(math.Min(1, w*8)))
			}
		case "flatten":
			m.V[i] = v.sub(ns[i].mul(v.sub(center).dot(ns[i]) * math.Min(1, w*8)))
		}
	}
}
func (m *Mesh) Paint(center Vec, radius float64, c RGB) int {
	count := 0
	for i, f := range m.F {
		v := m.V[f.A].add(m.V[f.B]).add(m.V[f.C]).mul(1. / 3).sub(center)
		if v.dot(v) <= radius*radius {
			m.F[i].Color = c
			if len(m.UV) == len(m.F) {
				m.UV[i].Texture = -1
			}
			count++
		}
	}
	return count
}

// Split every triangle into four while retaining shared geometry and per-face UV seams.
func (m *Mesh) Subdivide() error {
	if m.Surface != nil {
		return errors.New("Bake or remove 3D material before topology edits")
	}
	if len(m.F) == 0 {
		return errors.New("No mesh")
	}
	if len(m.F) > 500000 {
		return errors.New("Mesh too large to subdivide safely")
	}
	out := Mesh{Modifiers: append([]Modifier(nil), m.Modifiers...), V: append([]Vec(nil), m.V...), Textures: append([][]byte(nil), m.Textures...), Layers: cloneLayers(m.Layers), EstimateMissing: m.EstimateMissing}
	edges := map[[2]int]int{}
	mid := func(a, b int) int {
		key := [2]int{min(a, b), max(a, b)}
		if i, ok := edges[key]; ok {
			return i
		}
		i := len(out.V)
		out.V = append(out.V, m.V[a].add(m.V[b]).mul(.5))
		edges[key] = i
		return i
	}
	uvMid := func(a, b UVPoint) UVPoint { return UVPoint{(a.U + b.U) / 2, (a.V + b.V) / 2} }
	for i, f := range m.F {
		a, b, c := f.A, f.B, f.C
		ab, bc, ca := mid(a, b), mid(b, c), mid(c, a)
		out.F = append(out.F, Triangle{a, ab, ca, f.Color}, Triangle{ab, b, bc, f.Color}, Triangle{ca, bc, c, f.Color}, Triangle{ab, bc, ca, f.Color})
		if len(m.UV) == len(m.F) {
			u := m.UV[i]
			p, q, r := u.Points[0], u.Points[1], u.Points[2]
			pq, qr, rp := uvMid(p, q), uvMid(q, r), uvMid(r, p)
			for _, v := range [][3]UVPoint{{p, pq, rp}, {pq, q, qr}, {rp, qr, r}, {pq, qr, rp}} {
				out.UV = append(out.UV, FaceUV{u.Texture, v})
			}
		}
	}
	if e := validateAI(out); e != nil {
		return e
	}
	*m = out
	return nil
}
