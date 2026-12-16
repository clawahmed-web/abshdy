package main

import (
	"bytes"
	"errors"
	"fmt"
	"image"
	"math"
	"sort"
)

// Material overlay: UVs are attached to the existing 3D surface, not to a photo plane.
// Texture bytes are immutable; masks and mappings are copied for undo.
type SurfaceMaterial struct {
	Name     string
	Visible  bool
	UV       []FaceUV
	Colors   []RGB
	Textures [][]byte
	Mask     []bool
}

func (s *SurfaceMaterial) clone() *SurfaceMaterial {
	if s == nil {
		return nil
	}
	r := *s
	r.UV = append([]FaceUV(nil), s.UV...)
	r.Colors = append([]RGB(nil), s.Colors...)
	r.Mask = append([]bool(nil), s.Mask...)
	r.Textures = append([][]byte(nil), s.Textures...)
	return &r
}
func (s *SurfaceMaterial) validate(n int) error {
	if s == nil {
		return nil
	}
	if len(s.UV) != n || len(s.Colors) != n || len(s.Mask) != n || len(s.Textures) == 0 || len(s.Textures) > 64 {
		return errors.New("Invalid 3D material layer")
	}
	for _, b := range s.Textures {
		c, _, e := image.DecodeConfig(bytes.NewReader(b))
		if e != nil || c.Width > 4096 || c.Height > 4096 || c.Width < 1 || c.Height < 1 {
			return errors.New("Invalid 3D material texture")
		}
	}
	for _, uv := range s.UV {
		if uv.Texture < -1 || uv.Texture >= len(s.Textures) {
			return errors.New("Invalid 3D material UV index")
		}
		for _, p := range uv.Points {
			if math.IsNaN(p.U) || math.IsNaN(p.V) || math.IsInf(p.U, 0) || math.IsInf(p.V, 0) {
				return errors.New("Invalid 3D material UV")
			}
		}
	}
	return nil
}
func ComposeSurface(m Mesh) Mesh {
	s := m.Surface
	if s == nil {
		return m
	}
	out := m.Clone()
	out.Surface = nil
	if !s.Visible {
		return out
	}
	if len(out.UV) != len(out.F) {
		out.UV = make([]FaceUV, len(out.F))
		for i := range out.UV {
			out.UV[i].Texture = -1
		}
	}
	offset := len(out.Textures)
	out.Textures = append(out.Textures, s.Textures...)
	for i, on := range s.Mask {
		if !on || s.UV[i].Texture < 0 {
			continue
		}
		uv := s.UV[i]
		uv.Texture += offset
		out.UV[i] = uv
		out.F[i].Color = s.Colors[i]
	}
	return out
}

// Preserve native full-view texture as an independent removable layer.
func SeparateMaterial(m Mesh) (Mesh, error) {
	if m.Surface != nil {
		return m, errors.New("A 3D material layer already exists")
	}
	if err := RequireNeuralTexture(m); err != nil {
		return m, err
	}
	out := m.Clone()
	s := &SurfaceMaterial{Name: "AI / imported 360 material", Visible: true, UV: append([]FaceUV(nil), m.UV...), Textures: append([][]byte(nil), m.Textures...), Colors: make([]RGB, len(m.F)), Mask: make([]bool, len(m.F))}
	for i, f := range m.F {
		s.Colors[i] = f.Color
		s.Mask[i] = m.UV[i].Texture >= 0
		out.F[i].Color = RGB{185, 190, 203}
	}
	out.UV = nil
	out.Textures = nil
	out.Surface = s
	return out, nil
}

type donorTri struct {
	a, b, c, n, center, lo, hi Vec
	uv                         FaceUV
	color                      RGB
}

func vlo(a, b Vec) Vec { return Vec{math.Min(a.X, b.X), math.Min(a.Y, b.Y), math.Min(a.Z, b.Z)} }
func vhi(a, b Vec) Vec { return Vec{math.Max(a.X, b.X), math.Max(a.Y, b.Y), math.Max(a.Z, b.Z)} }
func coord(a Vec, k int) float64 {
	switch k {
	case 0:
		return a.X
	case 1:
		return a.Y
	default:
		return a.Z
	}
}
func dist2(a, b Vec) float64 { d := a.sub(b); return d.dot(d) }

// Closest point with barycentric weights, including triangle edges.
func closestTri(p Vec, t donorTri) (Vec, [3]float64) {
	a, b, c := t.a, t.b, t.c
	ab, ac, ap := b.sub(a), c.sub(a), p.sub(a)
	d1, d2 := ab.dot(ap), ac.dot(ap)
	if d1 <= 0 && d2 <= 0 {
		return a, [3]float64{1, 0, 0}
	}
	bp := p.sub(b)
	d3, d4 := ab.dot(bp), ac.dot(bp)
	if d3 >= 0 && d4 <= d3 {
		return b, [3]float64{0, 1, 0}
	}
	vc := d1*d4 - d3*d2
	if vc <= 0 && d1 >= 0 && d3 <= 0 {
		v := d1 / (d1 - d3)
		return a.add(ab.mul(v)), [3]float64{1 - v, v, 0}
	}
	cp := p.sub(c)
	d5, d6 := ab.dot(cp), ac.dot(cp)
	if d6 >= 0 && d5 <= d6 {
		return c, [3]float64{0, 0, 1}
	}
	vb := d5*d2 - d1*d6
	if vb <= 0 && d2 >= 0 && d6 <= 0 {
		w := d2 / (d2 - d6)
		return a.add(ac.mul(w)), [3]float64{1 - w, 0, w}
	}
	va := d3*d6 - d5*d4
	if va <= 0 && d4-d3 >= 0 && d5-d6 >= 0 {
		w := (d4 - d3) / ((d4 - d3) + (d5 - d6))
		return b.add(c.sub(b).mul(w)), [3]float64{0, 1 - w, w}
	}
	d := 1 / (va + vb + vc)
	v, w := vb*d, vc*d
	return a.add(ab.mul(v)).add(ac.mul(w)), [3]float64{1 - v - w, v, w}
}

type materialTree struct {
	lo, hi      Vec
	left, right *materialTree
	tris        []donorTri
}

func buildMaterialTree(ts []donorTri) *materialTree {
	n := &materialTree{lo: ts[0].lo, hi: ts[0].hi}
	for _, t := range ts[1:] {
		n.lo = vlo(n.lo, t.lo)
		n.hi = vhi(n.hi, t.hi)
	}
	if len(ts) <= 12 {
		n.tris = ts
		return n
	}
	d := n.hi.sub(n.lo)
	axis := 0
	if d.Y > d.X {
		axis = 1
	}
	if d.Z > coord(d, axis) {
		axis = 2
	}
	sort.Slice(ts, func(i, j int) bool { return coord(ts[i].center, axis) < coord(ts[j].center, axis) })
	mid := len(ts) / 2
	n.left = buildMaterialTree(ts[:mid])
	n.right = buildMaterialTree(ts[mid:])
	return n
}
func (n *materialTree) distance(p Vec) float64 {
	q := Vec{math.Max(n.lo.X, math.Min(n.hi.X, p.X)), math.Max(n.lo.Y, math.Min(n.hi.Y, p.Y)), math.Max(n.lo.Z, math.Min(n.hi.Z, p.Z))}
	return dist2(p, q)
}
func (n *materialTree) nearest(p, normal Vec, best *float64, hit **donorTri) {
	if n == nil || n.distance(p) > *best {
		return
	}
	for i := range n.tris {
		t := &n.tris[i]
		if normal.dot(t.n) < .45 {
			continue
		}
		q, _ := closestTri(p, *t)
		d := dist2(q, p)
		if d < *best {
			*best = d
			*hit = t
		}
	}
	if n.left != nil {
		a, b := n.left, n.right
		if b.distance(p) < a.distance(p) {
			a, b = b, a
		}
		a.nearest(p, normal, best, hit)
		b.nearest(p, normal, best, hit)
	}
}
func faceNormal(m Mesh, f Triangle) Vec {
	return m.V[f.B].sub(m.V[f.A]).cross(m.V[f.C].sub(m.V[f.A])).norm()
}

// Transfer a fully textured donor to the edited target. No original photograph
// is sampled. Reject poorly aligned donors, and leave unmatched faces alone.
func TransferMaterial(target, donor Mesh) (Mesh, int, error) {
	if e := validateAI(target); e != nil {
		return target, 0, e
	}
	if e := RequireNeuralTexture(donor); e != nil {
		return target, 0, e
	}
	if len(target.F) > 600000 || len(donor.F) > 600000 {
		return target, 0, errors.New("Simplify both meshes below 600,000 triangles")
	}
	lo, hi := target.V[0], target.V[0]
	for _, v := range target.V {
		lo = vlo(lo, v)
		hi = vhi(hi, v)
	}
	d := hi.sub(lo)
	limit := math.Max(d.X, math.Max(d.Y, d.Z)) * .045
	if limit <= 1e-8 {
		return target, 0, errors.New("Degenerate target")
	}
	ts := make([]donorTri, 0, len(donor.F))
	for i, f := range donor.F {
		uv := donor.UV[i]
		if uv.Texture < 0 {
			continue
		}
		a, b, c := donor.V[f.A], donor.V[f.B], donor.V[f.C]
		n := faceNormal(donor, f)
		if n.dot(n) < .5 {
			continue
		}
		ts = append(ts, donorTri{a, b, c, n, a.add(b).add(c).mul(1. / 3), vlo(a, vlo(b, c)), vhi(a, vhi(b, c)), uv, f.Color})
	}
	if len(ts) == 0 {
		return target, 0, errors.New("No donor triangles")
	}
	tree := buildMaterialTree(ts)
	s := &SurfaceMaterial{Name: "Transferred 360 material", Visible: true, UV: make([]FaceUV, len(target.F)), Colors: make([]RGB, len(target.F)), Mask: make([]bool, len(target.F)), Textures: append([][]byte(nil), donor.Textures...)}
	matched := 0
	for i, f := range target.F {
		s.UV[i].Texture = -1
		vs := [3]Vec{target.V[f.A], target.V[f.B], target.V[f.C]}
		p := vs[0].add(vs[1]).add(vs[2]).mul(1. / 3)
		best := limit * limit
		var t *donorTri
		tree.nearest(p, faceNormal(target, f), &best, &t)
		if t == nil {
			continue
		}
		uv := FaceUV{Texture: t.uv.Texture}
		valid := true
		for k, v := range vs {
			q, w := closestTri(v, *t)
			if dist2(q, v) > 4*limit*limit {
				valid = false
				break
			}
			for j, b := range w {
				uv.Points[k].U += b * t.uv.Points[j].U
				uv.Points[k].V += b * t.uv.Points[j].V
			}
		}
		if !valid {
			continue
		}
		s.UV[i] = uv
		s.Colors[i] = t.color
		s.Mask[i] = true
		matched++
	}
	if matched*10 < len(target.F)*7 {
		return target, matched, fmt.Errorf("Only %d%% matched; align a closer donor (no changes made)", matched*100/len(target.F))
	}
	out := target.Clone()
	out.Surface = s
	return out, matched, nil
}

// Surface brush changes mask only; normal filter reduces bleed across opposite surfaces.
func (m *Mesh) MaskSurface(center Vec, view Vec, r float64, restore bool) int {
	if m.Surface == nil || r <= 0 {
		return 0
	}
	s := m.Surface
	count := 0
	for i, f := range m.F {
		if s.UV[i].Texture < 0 || s.Mask[i] == restore {
			continue
		}
		p := m.V[f.A].add(m.V[f.B]).add(m.V[f.C]).mul(1. / 3)
		if dist2(p, center) <= r*r && faceNormal(*m, f).dot(view) > .15 {
			s.Mask[i] = restore
			count++
		}
	}
	return count
}

// Clear previous photo projection without modifying the new 3D overlay.
func (m *Mesh) ClearOldColors() {
	m.UV = nil
	m.Textures = nil
	m.Layers = nil
	m.EstimateMissing = false
	for i := range m.F {
		m.F[i].Color = RGB{185, 190, 203}
	}
}
