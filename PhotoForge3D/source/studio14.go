package main

import (
	"errors"
	"math"
	"sort"
)

// UVIsland follows shared edges only when both UV endpoints and texture agree.
func UVIsland(m Mesh, seed int) ([]int, error) {
	if e := validateAI(m); e != nil {
		return nil, e
	}
	if seed < 0 || seed >= len(m.F) || len(m.UV) != len(m.F) || m.UV[seed].Texture < 0 {
		return nil, errors.New("Select a textured face")
	}
	type side struct {
		face int
		a, b UVPoint
	}
	edges := map[EdgeID][]side{}
	for i, f := range m.F {
		q := m.UV[i]
		if q.Texture != m.UV[seed].Texture {
			continue
		}
		v := [3]int{f.A, f.B, f.C}
		for k, a := range v {
			j := (k + 1) % 3
			b := v[j]
			p, r := q.Points[k], q.Points[j]
			if a > b {
				p, r = r, p
			}
			e := edgeID(a, b)
			edges[e] = append(edges[e], side{i, p, r})
		}
	}
	eq := func(a, b UVPoint) bool { return math.Abs(a.U-b.U) < 1e-7 && math.Abs(a.V-b.V) < 1e-7 }
	adj := make([][]int, len(m.F))
	for _, s := range edges {
		if len(s) == 2 && eq(s[0].a, s[1].a) && eq(s[0].b, s[1].b) {
			a, b := s[0].face, s[1].face
			adj[a] = append(adj[a], b)
			adj[b] = append(adj[b], a)
		}
	}
	seen := map[int]bool{seed: true}
	q := []int{seed}
	for i := 0; i < len(q); i++ {
		for _, j := range adj[q[i]] {
			if !seen[j] {
				seen[j] = true
				q = append(q, j)
			}
		}
	}
	sort.Ints(q)
	return q, nil
}
func TransformUVIsland(m Mesh, seed int, du, dv, scale, deg float64) (Mesh, error) {
	ids, e := UVIsland(m, seed)
	if e != nil {
		return m, e
	}
	if !finite(du) || !finite(dv) || !finite(scale) || !finite(deg) || scale <= 0 || scale > 20 {
		return m, errors.New("Invalid UV transform")
	}
	p := UVPoint{}
	for _, i := range ids {
		for _, v := range m.UV[i].Points {
			p.U += v.U
			p.V += v.V
		}
	}
	p.U /= float64(3 * len(ids))
	p.V /= float64(3 * len(ids))
	out := m.Clone()
	s, c := math.Sincos(deg * math.Pi / 180)
	for _, i := range ids {
		for k, v := range m.UV[i].Points {
			x, y := (v.U-p.U)*scale, (v.V-p.V)*scale
			u, w := p.U+x*c-y*s+du, p.V+x*s+y*c+dv
			if !finite(u) || !finite(w) || math.Abs(u) > 100 || math.Abs(w) > 100 {
				return m, errors.New("UV range exceeded")
			}
			out.UV[i].Points[k] = UVPoint{u, w}
		}
	}
	return out, nil
}

// Shell color is a deliberate solid material override, never a photo projection.
func SetShellColor(m Mesh, face int, c RGB) (Mesh, error) {
	if e := validateAI(m); e != nil {
		return m, e
	}
	if face < 0 || face >= len(m.F) {
		return m, errors.New("Select a shell")
	}
	out := m.Clone()
	for _, g := range Shells(m) {
		k := sort.SearchInts(g, face)
		if k == len(g) || g[k] != face {
			continue
		}
		for _, i := range g {
			out.F[i].Color = c
			if len(out.UV) > 0 {
				out.UV[i].Texture = -1
			}
			if out.Surface != nil {
				out.Surface.Mask[i] = false
			}
		}
		return out, nil
	}
	return m, errors.New("Shell not found")
}

// A feature loop is the closed perimeter of the coplanar patch next to a selected edge.
func FeatureLoop(m Mesh, seed EdgeID, face int) ([]EdgeID, error) {
	if e := validateAI(m); e != nil {
		return nil, e
	}
	if face < 0 || face >= len(m.F) || !edgeExists(m, seed) {
		return nil, errors.New("Select an edge and adjacent face")
	}
	has := false
	for _, e := range faceEdges(m.F[face]) {
		has = has || e == seed
	}
	if !has {
		return nil, errors.New("Edge not on selected face")
	}
	n := faceNormal(m, m.F[face])
	p := m.V[m.F[face].A]
	adj := map[EdgeID][]int{}
	for i, f := range m.F {
		for _, e := range faceEdges(f) {
			adj[e] = append(adj[e], i)
		}
	}
	seen := map[int]bool{face: true}
	q := []int{face}
	for i := 0; i < len(q); i++ {
		for _, e := range faceEdges(m.F[q[i]]) {
			for _, j := range adj[e] {
				if !seen[j] && n.dot(faceNormal(m, m.F[j])) > .99999 && math.Abs(n.dot(m.V[m.F[j].A].sub(p))) < 1e-7 {
					seen[j] = true
					q = append(q, j)
				}
			}
		}
	}
	counts := map[EdgeID]int{}
	for _, i := range q {
		for _, e := range faceEdges(m.F[i]) {
			counts[e]++
		}
	}
	if counts[seed] != 1 {
		return nil, errors.New("Select a boundary crease, not an internal diagonal")
	}
	links := map[int][]int{}
	for e, k := range counts {
		if k == 1 {
			links[e[0]] = append(links[e[0]], e[1])
			links[e[1]] = append(links[e[1]], e[0])
		}
	}
	out := []EdgeID{seed}
	a, b := seed[0], seed[1]
	for b != seed[0] {
		if len(links[b]) != 2 || len(out) > len(counts) {
			return nil, errors.New("Branched boundary")
		}
		c := links[b][0]
		if c == a {
			c = links[b][1]
		}
		out = append(out, edgeID(b, c))
		a, b = b, c
	}
	return out, nil
}

// Plane section cut on a closed triangular shell. Splits crossing edges, retaining UV seams.
func SectionLoopCut(m Mesh, edge EdgeID, t float64) (Mesh, []EdgeID, error) {
	if e := topologyReady(m); e != nil {
		return m, nil, e
	}
	if !closedMesh(m) || len(m.F) > 20000 || !edgeExists(m, edge) || !finite(t) || t <= .01 || t >= .99 {
		return m, nil, errors.New("Section cut requires closed mesh <=20k faces and interior edge")
	}
	a, b := m.V[edge[0]], m.V[edge[1]]
	n := b.sub(a).norm()
	p := a.mul(1 - t).add(b.mul(t))
	d := make([]float64, len(m.V))
	for i, v := range m.V {
		d[i] = v.sub(p).dot(n)
		if math.Abs(d[i]) < 1e-8 {
			return m, nil, errors.New("Cut intersects a vertex; adjust offset")
		}
	}
	cuts := map[EdgeID]int{}
	keys := []EdgeID{}
	for _, f := range m.F {
		for _, e := range faceEdges(f) {
			if d[e[0]]*d[e[1]] < 0 {
				if _, ok := cuts[e]; !ok {
					cuts[e] = -1
					keys = append(keys, e)
				}
			}
		}
	}
	if len(keys) > 512 {
		return m, nil, errors.New("Section too complex; simplify mesh")
	}
	out := m
	for _, e := range keys {
		var err error
		var id int
		out, id, err = SplitEdge(out, e, d[e[0]]/(d[e[0]]-d[e[1]]))
		if err != nil {
			return m, nil, err
		}
		cuts[e] = id
	}
	loop := []EdgeID{}
	for _, f := range m.F {
		v := []int{}
		for _, e := range faceEdges(f) {
			if j, ok := cuts[e]; ok {
				v = append(v, j)
			}
		}
		if len(v) == 2 {
			e := edgeID(v[0], v[1])
			if !edgeExists(out, e) {
				return m, nil, errors.New("Section chord failed")
			}
			loop = append(loop, e)
		}
	}
	if !closedMesh(out) {
		return m, nil, errors.New("Invalid cut topology")
	}
	return out, loop, nil
}
