package main

import (
	"errors"
	"math"
)

// RemoveRegion removes faces whose centroids lie in the selected ball. It
// accepts only a single simple cut loop, caps it, and leaves all other faces
// and UVs intact. Complex cuts fail without changing the input mesh.
func RemoveRegion(m Mesh, center Vec, radius float64) (Mesh, error) {
	if m.Surface != nil {
		return m, errors.New("Bake or remove 3D material before topology edits")
	}
	if err := validateAI(m); err != nil {
		return m, err
	}
	if radius <= 0 || math.IsNaN(radius) || math.IsInf(radius, 0) {
		return m, errors.New("Invalid cut radius")
	}
	type edgeUse struct{ a, b, kept, cut int }
	edges := map[[2]int]edgeUse{}
	out := m.Clone()
	out.F = nil
	out.UV = nil
	removed := 0
	for i, f := range m.F {
		d := m.V[f.A].add(m.V[f.B]).add(m.V[f.C]).mul(1.0 / 3).sub(center)
		cut := d.dot(d) < radius*radius
		if cut {
			removed++
		} else {
			out.F = append(out.F, f)
			if len(m.UV) > 0 {
				out.UV = append(out.UV, m.UV[i])
			}
		}
		for _, e := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
			k := [2]int{min(e[0], e[1]), max(e[0], e[1])}
			v := edges[k]
			if cut {
				v.cut++
			} else {
				v.kept++
				v.a = e[0]
				v.b = e[1]
			}
			edges[k] = v
		}
	}
	if removed == 0 || len(out.F) == 0 {
		return m, errors.New("Cut must select part of the mesh")
	}
	next := map[int]int{}
	incoming := map[int]int{}
	for _, e := range edges {
		if e.cut == 0 {
			continue
		}
		if e.cut+e.kept != 2 {
			return m, errors.New("Cut touches open or non-manifold geometry")
		}
		if e.kept == 1 {
			if _, ok := next[e.b]; ok {
				return m, errors.New("Cut boundary branches")
			}
			next[e.b] = e.a
			incoming[e.a]++
		}
	}
	if len(next) < 3 {
		return m, errors.New("No repairable cut boundary")
	}
	start := len(m.V)
	for a := range next {
		if incoming[a] != 1 {
			return m, errors.New("Open cut boundary")
		}
		if a < start {
			start = a
		}
	}
	loop := []int{start}
	for a := next[start]; a != start; a = next[a] {
		if len(loop) >= len(next) {
			return m, errors.New("Invalid cut loop")
		}
		if _, ok := next[a]; !ok {
			return m, errors.New("Open cut loop")
		}
		loop = append(loop, a)
	}
	if len(loop) != len(next) {
		return m, errors.New("Multiple cut loops; use a smaller selection")
	}
	p := Vec{}
	for _, a := range loop {
		p = p.add(m.V[a])
	}
	p = p.mul(1 / float64(len(loop)))
	n := Vec{}
	for i, a := range loop {
		b := loop[(i+1)%len(loop)]
		n = n.add(m.V[a].sub(p).cross(m.V[b].sub(p)))
	}
	if n.dot(n) < 1e-18 {
		return m, errors.New("Degenerate repair boundary")
	}
	n = n.norm()
	for i, a := range loop {
		b := loop[(i+1)%len(loop)]
		if m.V[a].sub(p).cross(m.V[b].sub(p)).dot(n) <= 1e-10 {
			return m, errors.New("Complex boundary; reduce brush radius")
		}
	}
	capIndex := len(out.V)
	out.V = append(out.V, p)
	for i, a := range loop {
		out.F = append(out.F, Triangle{a, loop[(i+1)%len(loop)], capIndex, RGB{185, 190, 203}})
		if len(m.UV) > 0 {
			out.UV = append(out.UV, FaceUV{Texture: -1})
		}
	}
	// Remove unreferenced vertices, including the removed protrusion.
	used := make([]bool, len(out.V))
	for _, f := range out.F {
		used[f.A] = true
		used[f.B] = true
		used[f.C] = true
	}
	ids := make([]int, len(out.V))
	verts := []Vec{}
	for i, v := range out.V {
		if used[i] {
			ids[i] = len(verts)
			verts = append(verts, v)
		}
	}
	for i, f := range out.F {
		out.F[i].A = ids[f.A]
		out.F[i].B = ids[f.B]
		out.F[i].C = ids[f.C]
	}
	out.V = verts
	if err := validateAI(out); err != nil {
		return m, err
	}
	return out, nil
}
