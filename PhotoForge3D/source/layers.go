package main

import (
	"bytes"
	"container/heap"
	"errors"
	"image"
	"math"
)

// An editable photo layer is independent of mesh topology and its base material.
// Source pixels are immutable; only the user mask and transform are editable.
type PhotoLayer struct {
	Name                  string
	Angle                 Angle
	W, H                  int
	PNG                   []byte
	Mask                  []bool
	Erased                []bool `json:",omitempty"`
	Visible               bool
	U, V, Scale, Rotation float64
}

func NewPhotoLayer(r Ref) (PhotoLayer, error) {
	p, e := makeProjection(testProjectionMesh(), r)
	if e != nil {
		return PhotoLayer{}, e
	}
	x0, y0 := r.W, r.H
	for i, v := range r.Mask {
		if v {
			x0 = min(x0, i%r.W)
			y0 = min(y0, i/r.W)
		}
	}
	mask := make([]bool, p.width*p.height)
	for y := 0; y < p.height; y++ {
		for x := 0; x < p.width; x++ {
			mask[y*p.width+x] = r.Mask[(y+y0)*r.W+x+x0]
		}
	}
	return PhotoLayer{Name: r.Name, Angle: r.Angle, W: p.width, H: p.height, PNG: p.texture, Mask: mask, Visible: true, Scale: 1}, nil
}
func testProjectionMesh() Mesh { return Mesh{V: []Vec{{-1, -1, -1}, {1, 1, 1}}} }
func cloneLayers(ls []PhotoLayer) []PhotoLayer {
	if len(ls) == 0 {
		return nil
	}
	out := append([]PhotoLayer(nil), ls...)
	for i := range out {
		out[i].Erased = append([]bool(nil), ls[i].Erased...)
	}
	return out
}
func validateLayers(ls []PhotoLayer) error {
	if len(ls) > 16 {
		return errors.New("Maximum 16 photo layers")
	}
	for _, l := range ls {
		if l.W < 2 || l.H < 2 || l.W > 2048 || l.H > 2048 || len(l.Mask) != l.W*l.H || len(l.PNG) == 0 || len(l.PNG) > 32<<20 || (len(l.Erased) != 0 && len(l.Erased) != len(l.Mask)) {
			return errors.New("Invalid photo layer")
		}
		for _, v := range []float64{l.U, l.V, l.Scale, l.Rotation, l.Angle.Yaw, l.Angle.Pitch} {
			if math.IsNaN(v) || math.IsInf(v, 0) {
				return errors.New("Invalid layer transform")
			}
		}
		if l.Scale < .05 || l.Scale > 20 {
			return errors.New("Invalid layer scale")
		}
		c, _, e := image.DecodeConfig(bytes.NewReader(l.PNG))
		if e != nil || c.Width != l.W || c.Height != l.H {
			return errors.New("Invalid layer image")
		}
	}
	return nil
}

type layerView struct {
	l                      PhotoLayer
	r, u, o                Vec
	x0, x1, y0, y1, z0, z1 float64
}

func newLayerView(m Mesh, l PhotoLayer) layerView {
	p := layerView{l: l}
	p.r, p.u, p.o = basis(l.Angle.Yaw, l.Angle.Pitch)
	p.x0, p.y0, p.z0 = math.Inf(1), math.Inf(1), math.Inf(1)
	p.x1, p.y1, p.z1 = math.Inf(-1), math.Inf(-1), math.Inf(-1)
	for _, v := range m.V {
		x, y, z := v.dot(p.r), v.dot(p.u), v.dot(p.o)
		p.x0 = math.Min(p.x0, x)
		p.x1 = math.Max(p.x1, x)
		p.y0 = math.Min(p.y0, y)
		p.y1 = math.Max(p.y1, y)
		p.z0 = math.Min(p.z0, z)
		p.z1 = math.Max(p.z1, z)
	}
	return p
}
func (p layerView) raw(v Vec) UVPoint {
	return UVPoint{(v.dot(p.r) - p.x0) / math.Max(1e-9, p.x1-p.x0), (v.dot(p.u) - p.y0) / math.Max(1e-9, p.y1-p.y0)}
}
func (p layerView) uv(v Vec) UVPoint {
	q := p.raw(v)
	x, y := (q.U-.5-p.l.U)/p.l.Scale, (q.V-.5-p.l.V)/p.l.Scale
	a := -p.l.Rotation * math.Pi / 180
	c, s := math.Cos(a), math.Sin(a)
	return UVPoint{.5 + x*c - y*s, .5 + x*s + y*c}
}
func (l PhotoLayer) pixel(q UVPoint) int {
	if q.U < 0 || q.U > 1 || q.V < 0 || q.V > 1 {
		return -1
	}
	return min(l.H-1, int((1-q.V)*float64(l.H)))*l.W + min(l.W-1, int(q.U*float64(l.W)))
}
func (l *PhotoLayer) eraseAt(m Mesh, v Vec, r float64, restore bool) bool {
	if !l.Visible || r <= 0 {
		return false
	}
	p := newLayerView(m, *l)
	raw := p.raw(v)
	z := p.depth(m)
	ix, iy := int(math.Round(clamp01(raw.U)*(depthN-1))), int(math.Round(clamp01(raw.V)*(depthN-1)))
	if v.dot(p.o) < z[iy*depthN+ix]-math.Max(1e-5, (p.z1-p.z0)*.018) {
		return false
	}
	q := p.uv(v)
	if l.pixel(q) < 0 {
		return false
	}
	if len(l.Erased) == 0 {
		l.Erased = make([]bool, len(l.Mask))
	}
	changed := false
	for y := max(0, int((1-q.V-r)*float64(l.H))); y < min(l.H, int(math.Ceil((1-q.V+r)*float64(l.H)))); y++ {
		for x := max(0, int((q.U-r)*float64(l.W))); x < min(l.W, int(math.Ceil((q.U+r)*float64(l.W)))); x++ {
			a, b := (float64(x)+.5)/float64(l.W)-q.U, 1-(float64(y)+.5)/float64(l.H)-q.V
			i := y*l.W + x
			if a*a+b*b <= r*r && l.Mask[i] && l.Erased[i] == restore {
				l.Erased[i] = !restore
				changed = true
			}
		}
	}
	return changed
}

// Depth buffer in the reference camera. Back-facing and occluded triangles never
// receive the front photo. The original silhouette mask is also respected.
const depthN = 256

func (p layerView) depth(m Mesh) []float64 {
	z := make([]float64, depthN*depthN)
	for i := range z {
		z[i] = math.Inf(-1)
	}
	pts := make([]Point, len(m.V))
	for i, v := range m.V {
		q := p.raw(v)
		pts[i] = Point{q.U * float64(depthN-1), q.V * float64(depthN-1), v.dot(p.o)}
	}
	edge := func(a, b Point, x, y float64) float64 { return (x-a.X)*(b.Y-a.Y) - (y-a.Y)*(b.X-a.X) }
	for _, f := range m.F {
		a, b, c := pts[f.A], pts[f.B], pts[f.C]
		area := edge(a, b, c.X, c.Y)
		if math.Abs(area) < 1e-10 {
			continue
		}
		for y := max(0, int(math.Floor(math.Min(a.Y, math.Min(b.Y, c.Y))))); y <= min(depthN-1, int(math.Ceil(math.Max(a.Y, math.Max(b.Y, c.Y))))); y++ {
			for x := max(0, int(math.Floor(math.Min(a.X, math.Min(b.X, c.X))))); x <= min(depthN-1, int(math.Ceil(math.Max(a.X, math.Max(b.X, c.X))))); x++ {
				u, v := edge(b, c, float64(x), float64(y))/area, edge(c, a, float64(x), float64(y))/area
				w := 1 - u - v
				if u >= 0 && v >= 0 && w >= 0 {
					idx := y*depthN + x
					z[idx] = math.Max(z[idx], u*a.Z+v*b.Z+w*c.Z)
				}
			}
		}
		// Keep small triangles represented even if no pixel center lies inside.
		x, y := int(math.Round((a.X+b.X+c.X)/3)), int(math.Round((a.Y+b.Y+c.Y)/3))
		if x >= 0 && x < depthN && y >= 0 && y < depthN {
			idx := y*depthN + x
			z[idx] = math.Max(z[idx], (a.Z+b.Z+c.Z)/3)
		}
	}
	return z
}
func (p layerView) visible(z []float64, v, n Vec) bool {
	if n.dot(p.o) < .22 {
		return false
	}
	q := p.raw(v)
	x, y := int(math.Round(clamp01(q.U)*(depthN-1))), int(math.Round(clamp01(q.V)*(depthN-1)))
	return v.dot(p.o) >= z[y*depthN+x]-math.Max(1e-5, (p.z1-p.z0)*.018)
}

type layerStats struct{ Observed, Estimated, Uncolored int }

// ComposeLayers is a read-only view/export material. It never changes base mesh.
func ComposeLayers(m Mesh) (Mesh, layerStats, error) {
	var stats layerStats
	m = ComposeSurface(m)
	if len(m.Layers) == 0 {
		return m, stats, nil
	}
	if e := validateLayers(m.Layers); e != nil {
		return m, stats, e
	}
	if len(m.F) > 600000 {
		return m, stats, errors.New("Layer preview limited to 600,000 faces; simplify first")
	}
	out := m.Clone()
	out.Layers = nil
	out.EstimateMissing = false
	if len(out.UV) != len(out.F) {
		out.UV = make([]FaceUV, len(out.F))
		for i := range out.UV {
			out.UV[i].Texture = -1
		}
	}
	observed := make([]bool, len(m.F))
	blocked := make([]bool, len(m.F))
	centers := make([]Vec, len(m.F))
	normals := make([]Vec, len(m.F))
	for i, f := range m.F {
		a, b, c := m.V[f.A], m.V[f.B], m.V[f.C]
		centers[i] = a.add(b).add(c).mul(1. / 3)
		normals[i] = b.sub(a).cross(c.sub(a)).norm()
	}
	for _, l := range m.Layers {
		if !l.Visible {
			continue
		}
		im, _, e := image.Decode(bytes.NewReader(l.PNG))
		if e != nil {
			return m, stats, e
		}
		p := newLayerView(m, l)
		z := p.depth(m)
		ti := len(out.Textures)
		out.Textures = append(out.Textures, l.PNG)
		for i, f := range m.F {
			if !p.visible(z, centers[i], normals[i]) {
				continue
			}
			// Visible gaps created by moving or masking a layer must stay gaps,
			// not be filled by the hidden-surface estimator.
			if !observed[i] {
				blocked[i] = true
			}
			q := p.uv(centers[i])
			idx := l.pixel(q)
			if idx < 0 || !l.Mask[idx] {
				continue
			}
			if len(l.Erased) > 0 && l.Erased[idx] {
				if !observed[i] {
					blocked[i] = true
				}
				continue
			}
			// Preserve full UV detail on genuinely visible surfaces. No back projection.
			a, b, c := p.uv(m.V[f.A]), p.uv(m.V[f.B]), p.uv(m.V[f.C])
			for _, v := range []*UVPoint{&a, &b, &c} {
				v.U = clamp01(v.U)
				v.V = clamp01(v.V)
			}
			out.UV[i] = FaceUV{ti, [3]UVPoint{a, b, c}}
			out.F[i].Color = sampleTexture(im, q.U, q.V)
			observed[i] = true
			blocked[i] = false
		}
	}
	for _, v := range observed {
		if v {
			stats.Observed++
		}
	}
	if m.EstimateMissing && stats.Observed > 0 {
		stats.Estimated = estimateSurfaceColors(m, &out, observed, blocked)
	}
	stats.Uncolored = len(m.F) - stats.Observed - stats.Estimated
	return out, stats, nil
}

type colorNode struct {
	i int
	d float64
}
type colorHeap []colorNode

func (h colorHeap) Len() int { return len(h) }
func (h colorHeap) Less(i, j int) bool {
	if h[i].d == h[j].d {
		return h[i].i < h[j].i
	}
	return h[i].d < h[j].d
}
func (h colorHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *colorHeap) Push(x any)   { *h = append(*h, x.(colorNode)) }
func (h *colorHeap) Pop() any     { a := *h; x := a[len(a)-1]; *h = a[:len(a)-1]; return x }

// Geodesic palette completion, NOT neural texture generation. Horizontal
// propagation is favored so e.g. head, shirt and legs don't borrow one another's
// colors as easily. Unconnected regions without observations remain unchanged.
func estimateSurfaceColors(m Mesh, out *Mesh, observed, blocked []bool) int {
	n := len(m.V)
	adj := make([][]int, n)
	dist := make([]float64, n)
	colors := make([]RGB, n)
	sums := make([][4]int, n)
	for i := range dist {
		dist[i] = math.Inf(1)
	}
	for i, f := range m.F {
		for _, e := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
			adj[e[0]] = append(adj[e[0]], e[1])
			adj[e[1]] = append(adj[e[1]], e[0])
		}
		if observed[i] {
			c := out.F[i].Color
			for _, j := range []int{f.A, f.B, f.C} {
				sums[j][0] += int(c.R)
				sums[j][1] += int(c.G)
				sums[j][2] += int(c.B)
				sums[j][3]++
			}
		}
	}
	h := &colorHeap{}
	for i, s := range sums {
		if s[3] > 0 {
			colors[i] = RGB{uint8(s[0] / s[3]), uint8(s[1] / s[3]), uint8(s[2] / s[3])}
			dist[i] = 0
			heap.Push(h, colorNode{i, 0})
		}
	}
	for h.Len() > 0 {
		q := heap.Pop(h).(colorNode)
		if q.d > dist[q.i] {
			continue
		}
		for _, j := range adj[q.i] {
			v := m.V[j].sub(m.V[q.i])
			d := q.d + math.Sqrt(v.dot(v)) + 3*math.Abs(v.Z) + 1e-9
			if d < dist[j] {
				dist[j] = d
				colors[j] = colors[q.i]
				heap.Push(h, colorNode{j, d})
			}
		}
	}
	count := 0
	for i, f := range m.F {
		if observed[i] || blocked[i] || out.UV[i].Texture >= 0 || math.IsInf(dist[f.A], 1) || math.IsInf(dist[f.B], 1) || math.IsInf(dist[f.C], 1) {
			continue
		}
		a, b, c := colors[f.A], colors[f.B], colors[f.C]
		out.F[i].Color = RGB{uint8((int(a.R) + int(b.R) + int(c.R)) / 3), uint8((int(a.G) + int(b.G) + int(c.G)) / 3), uint8((int(a.B) + int(b.B) + int(c.B)) / 3)}
		count++
	}
	return count
}
