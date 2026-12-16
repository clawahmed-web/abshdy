package main

import (
	"errors"
	"math"
	"sort"
)

// Shells groups faces by shared vertices. Stable order follows first face.
func Shells(m Mesh) [][]int {
	parent := make([]int, len(m.V))
	for i := range parent {
		parent[i] = i
	}
	var root func(int) int
	root = func(i int) int {
		for parent[i] != i {
			parent[i] = parent[parent[i]]
			i = parent[i]
		}
		return i
	}
	for _, f := range m.F {
		a := root(f.A)
		parent[root(f.B)] = a
		parent[root(f.C)] = a
	}
	groups := [][]int{}
	lookup := map[int]int{}
	for i, f := range m.F {
		r := root(f.A)
		j, ok := lookup[r]
		if !ok {
			j = len(groups)
			lookup[r] = j
			groups = append(groups, nil)
		}
		groups[j] = append(groups[j], i)
	}
	return groups
}
func ShellCopy(m Mesh, face int) (RegionCopy, error) {
	if e := topologyReady(m); e != nil {
		return RegionCopy{}, e
	}
	if face < 0 || face >= len(m.F) {
		return RegionCopy{}, errors.New("Select a shell")
	}
	var c RegionCopy
	ids := map[int]int{}
	c.Textures = append([][]byte(nil), m.Textures...)
	for _, group := range Shells(m) {
		if k := sort.SearchInts(group, face); k >= len(group) || group[k] != face {
			continue
		}
		for _, i := range group {
			f := m.F[i]
			vs := [3]int{f.A, f.B, f.C}
			for k, v := range vs {
				j, ok := ids[v]
				if !ok {
					j = len(c.V)
					ids[v] = j
					c.V = append(c.V, m.V[v])
				}
				vs[k] = j
			}
			c.F = append(c.F, Triangle{vs[0], vs[1], vs[2], f.Color})
			if len(m.UV) > 0 {
				c.UV = append(c.UV, m.UV[i])
			}
		}
		return c, nil
	}
	return c, errors.New("Shell not found")
}
func DeleteShell(m Mesh, face int) (Mesh, error) {
	if e := topologyReady(m); e != nil {
		return m, e
	}
	if face < 0 || face >= len(m.F) {
		return m, errors.New("Select a shell")
	}
	remove := map[int]bool{}
	for _, group := range Shells(m) {
		if k := sort.SearchInts(group, face); k < len(group) && group[k] == face {
			for _, i := range group {
				remove[i] = true
			}
			break
		}
	}
	if len(remove) == len(m.F) {
		return m, errors.New("Cannot delete the last shell")
	}
	out := m.Clone()
	out.V = nil
	out.F = nil
	out.UV = nil
	ids := map[int]int{}
	used := make([]bool, len(m.V))
	for i, f := range m.F {
		if !remove[i] {
			used[f.A] = true
			used[f.B] = true
			used[f.C] = true
		}
	}
	for i, v := range m.V {
		if used[i] {
			ids[i] = len(out.V)
			out.V = append(out.V, v)
		}
	}
	for i, f := range m.F {
		if remove[i] {
			continue
		}
		vs := [3]int{f.A, f.B, f.C}
		for k, v := range vs {
			vs[k] = ids[v]
		}
		out.F = append(out.F, Triangle{vs[0], vs[1], vs[2], f.Color})
		if len(m.UV) > 0 {
			out.UV = append(out.UV, m.UV[i])
		}
	}
	if e := validateAI(out); e != nil {
		return m, e
	}
	return out, nil
}

// Extrude a connected coplanar patch, not individual triangles. Reject open,
// branched and nonmanifold boundaries. Original mesh and UVs remain untouched.
func ExtrudePlane(m Mesh, face int, height float64) (Mesh, error) {
	if e := topologyReady(m); e != nil {
		return m, e
	}
	if face < 0 || face >= len(m.F) || !finite(height) || math.Abs(height) < 1e-6 || math.Abs(height) > 10 {
		return m, errors.New("Select a face and valid extrusion")
	}
	n := faceNormal(m, m.F[face])
	if n.dot(n) < .5 {
		return m, errors.New("Degenerate seed")
	}
	origin := m.V[m.F[face].A]
	type edge [2]int
	key := func(a, b int) edge { return edge{min(a, b), max(a, b)} }
	uses := map[edge][]int{}
	edges := func(f Triangle) [][2]int { return [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} }
	for i, f := range m.F {
		for _, e := range edges(f) {
			k := key(e[0], e[1])
			uses[k] = append(uses[k], i)
		}
	}
	flat := func(i int) bool {
		f := m.F[i]
		if faceNormal(m, f).dot(n) < .99999 {
			return false
		}
		for _, v := range []int{f.A, f.B, f.C} {
			if math.Abs(m.V[v].sub(origin).dot(n)) > 1e-5 {
				return false
			}
		}
		return true
	}
	chosen := map[int]bool{face: true}
	q := []int{face}
	for k := 0; k < len(q); k++ {
		for _, e := range edges(m.F[q[k]]) {
			for _, j := range uses[key(e[0], e[1])] {
				if !chosen[j] && flat(j) {
					chosen[j] = true
					q = append(q, j)
				}
			}
		}
	}
	sort.Ints(q)
	rim := [][2]int{}
	in, outdeg := map[int]int{}, map[int]int{}
	boundary := map[int]bool{}
	for _, i := range q {
		for _, e := range edges(m.F[i]) {
			u := uses[key(e[0], e[1])]
			if len(u) != 2 {
				return m, errors.New("Extrusion needs closed manifold edges")
			}
			if chosen[u[0]] && chosen[u[1]] {
				continue
			}
			rim = append(rim, e)
			outdeg[e[0]]++
			in[e[1]]++
			boundary[e[0]] = true
			boundary[e[1]] = true
		}
	}
	if len(rim) < 3 {
		return m, errors.New("No extrusion boundary")
	}
	for v := range boundary {
		if in[v] != 1 || outdeg[v] != 1 {
			return m, errors.New("Branched extrusion boundary")
		}
	}
	// Interior patch vertices cannot also be used by unrelated faces.
	interior := map[int]bool{}
	for _, i := range q {
		f := m.F[i]
		for _, v := range []int{f.A, f.B, f.C} {
			if !boundary[v] {
				interior[v] = true
			}
		}
	}
	for i, f := range m.F {
		if !chosen[i] && (interior[f.A] || interior[f.B] || interior[f.C]) {
			return m, errors.New("Patch has shared interior vertices")
		}
	}
	out := m.Clone()
	ids := map[int]int{}
	for _, i := range q {
		f := m.F[i]
		vs := [3]int{f.A, f.B, f.C}
		for k, v := range vs {
			j, ok := ids[v]
			if !ok {
				if boundary[v] {
					j = len(out.V)
					out.V = append(out.V, m.V[v].add(n.mul(height)))
				} else {
					j = v
					out.V[v] = m.V[v].add(n.mul(height))
				}
				ids[v] = j
			}
			vs[k] = j
		}
		out.F[i] = Triangle{vs[0], vs[1], vs[2], f.Color}
	}
	for _, e := range rim {
		a, b := e[0], e[1]
		appendFace(&out, Triangle{a, b, ids[b], m.F[face].Color}, bareUV())
		appendFace(&out, Triangle{a, ids[b], ids[a], m.F[face].Color}, bareUV())
	}
	if e := validateAI(out); e != nil {
		return m, e
	}
	before, after := InspectMesh(m), InspectMesh(out)
	if after.Boundary > before.Boundary || after.NonManifold > before.NonManifold || after.ReversedEdges > before.ReversedEdges || after.Degenerate > before.Degenerate {
		return m, errors.New("Extrusion would damage topology")
	}
	return out, nil
}

type Modifier struct {
	Kind    string
	Enabled bool
	Value   float64
}

func ValidateModifiers(s []Modifier) error {
	if len(s) > 12 {
		return errors.New("Maximum 12 modifiers")
	}
	for _, v := range s {
		if !finite(v.Value) {
			return errors.New("Invalid modifier value")
		}
		switch v.Kind {
		case "smooth":
			if v.Value < 0 || v.Value > 1 {
				return errors.New("Smooth strength must be 0–1")
			}
		case "subdivide":
			if v.Value != 1 {
				return errors.New("Subdivision requires one level")
			}
		case "weld":
			if v.Value < 1e-8 || v.Value > .1 {
				return errors.New("Invalid weld distance")
			}
		default:
			return errors.New("Unknown modifier")
		}
	}
	return nil
}
func SmoothBoundary(m *Mesh, strength float64) {
	type E [2]int
	edges := map[E]int{}
	adj := make([][]int, len(m.V))
	for _, f := range m.F {
		for _, e := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
			a, b := min(e[0], e[1]), max(e[0], e[1])
			k := E{a, b}
			if edges[k] == 0 {
				adj[a] = append(adj[a], b)
				adj[b] = append(adj[b], a)
			}
			edges[k]++
		}
	}
	fixed := make([]bool, len(m.V))
	for e, n := range edges {
		if n != 2 {
			fixed[e[0]] = true
			fixed[e[1]] = true
		}
	}
	old := append([]Vec(nil), m.V...)
	for i, a := range adj {
		if fixed[i] || len(a) == 0 {
			continue
		}
		p := Vec{}
		for _, j := range a {
			p = p.add(old[j])
		}
		m.V[i] = old[i].mul(1 - strength).add(p.mul(strength / float64(len(a))))
	}
}

// Evaluate stack transactionally. The returned mesh has no pending modifiers.
func EvaluateModifiers(m Mesh) (Mesh, error) {
	if e := validateAI(m); e != nil {
		return m, e
	}
	out := m.Clone()
	out.Modifiers = nil
	for _, v := range m.Modifiers {
		if !v.Enabled {
			continue
		}
		if len(out.F) > 500000 {
			return m, errors.New("Modifier preview exceeds safe mesh size")
		}
		switch v.Kind {
		case "smooth":
			SmoothBoundary(&out, v.Value)
		case "subdivide":
			if len(out.F) > 125000 {
				return m, errors.New("Subdivision exceeds 500,000 face preview budget")
			}
			if e := out.Subdivide(); e != nil {
				return m, e
			}
		case "weld":
			next, _, e := WeldNear(out, v.Value)
			if e != nil {
				return m, e
			}
			out = next
		}
		if e := validateAI(out); e != nil {
			return m, e
		}
	}
	return out, nil
}

// BridgeBoundaries stitches exactly two simple equal-size oriented boundary
// loops. It chooses the nearest cyclic correspondence and preserves original
// faces and UVs. It is not an intersection Boolean or a self-intersection test.
func BridgeBoundaries(m Mesh) (Mesh, error) {
	if e := topologyReady(m); e != nil {
		return m, e
	}
	type use struct{ a, b, n int }
	edges := map[[2]int]use{}
	for _, f := range m.F {
		for _, e := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
			k := [2]int{min(e[0], e[1]), max(e[0], e[1])}
			v := edges[k]
			v.a, v.b, v.n = e[0], e[1], v.n+1
			edges[k] = v
		}
	}
	before := InspectMesh(m)
	if before.NonManifold > 0 || before.ReversedEdges > 0 || before.Degenerate > 0 {
		return m, errors.New("Repair invalid topology before bridging")
	}
	next := map[int]int{}
	in := map[int]int{}
	for _, v := range edges {
		if v.n == 1 {
			if _, ok := next[v.b]; ok {
				return m, errors.New("Branched boundary")
			}
			next[v.b] = v.a
			in[v.a]++
		}
	}
	for v := range next {
		if in[v] != 1 {
			return m, errors.New("Open boundary chain")
		}
	}
	starts := make([]int, 0, len(next))
	for v := range next {
		starts = append(starts, v)
	}
	sort.Ints(starts)
	seen := map[int]bool{}
	loops := [][]int{}
	for _, v := range starts {
		if seen[v] {
			continue
		}
		loop := []int{}
		for a := v; !seen[a]; a = next[a] {
			seen[a] = true
			loop = append(loop, a)
		}
		if len(loop) < 3 {
			return m, errors.New("Degenerate loop")
		}
		loops = append(loops, loop)
	}
	if len(loops) != 2 || len(loops[0]) != len(loops[1]) {
		return m, errors.New("Bridge requires exactly two equal-size boundary loops")
	}
	a, b := loops[0], loops[1]
	n := len(a)
	if n > 2048 {
		return m, errors.New("Bridge limited to 2048 vertices per loop")
	}
	best := math.Inf(1)
	offset := 0
	for s := 0; s < n; s++ {
		cost := 0.
		for i, v := range a {
			cost += dist2(m.V[v], m.V[b[(s-i+n)%n]])
		}
		if cost < best {
			best = cost
			offset = s
		}
	}
	out := m.Clone()
	for i, v := range a {
		j := (i + 1) % n
		x, y := b[(offset-i+n)%n], b[(offset-j+n)%n]
		appendFace(&out, Triangle{v, a[j], y, neutral}, bareUV())
		appendFace(&out, Triangle{v, y, x, neutral}, bareUV())
	}
	if e := validateAI(out); e != nil {
		return m, e
	}
	if h := InspectMesh(out); h != (MeshHealth{}) {
		return m, errors.New("Bridge rejected: resulting topology is invalid")
	}
	return out, nil
}
