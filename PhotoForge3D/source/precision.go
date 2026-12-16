package main

import (
	"errors"
	"math"
	"sort"
)

type EdgeID [2]int

func edgeID(a, b int) EdgeID { return EdgeID{min(a, b), max(a, b)} }
func faceEdges(f Triangle) []EdgeID {
	return []EdgeID{edgeID(f.A, f.B), edgeID(f.B, f.C), edgeID(f.C, f.A)}
}
func edgeExists(m Mesh, e EdgeID) bool {
	for _, f := range m.F {
		for _, k := range faceEdges(f) {
			if k == e {
				return true
			}
		}
	}
	return false
}
func segmentDistance(x, y float64, a, b Point) (float64, float64) {
	dx, dy := b.X-a.X, b.Y-a.Y
	d := dx*dx + dy*dy
	if d < 1e-12 {
		return math.Hypot(x-a.X, y-a.Y), 0
	}
	t := math.Max(0, math.Min(1, ((x-a.X)*dx+(y-a.Y)*dy)/d))
	return math.Hypot(x-a.X-t*dx, y-a.Y-t*dy), t
}

// Select an edge of the frontmost triangle under the cursor, avoiding hidden edges.
func PickEdge(m Mesh, c Camera, w, h int, x, y float64) (EdgeID, bool) {
	id, _, ok := PickFace(m, c, w, h, x, y)
	if !ok {
		return EdgeID{}, false
	}
	best := math.Inf(1)
	var out EdgeID
	for _, e := range faceEdges(m.F[id]) {
		d, _ := segmentDistance(x, y, project(m.V[e[0]], c, w, h), project(m.V[e[1]], c, w, h))
		if d < best {
			best = d
			out = e
		}
	}
	return out, best <= 18
}
func mixUV(a, b UVPoint, t float64) UVPoint { return UVPoint{a.U + (b.U-a.U)*t, a.V + (b.V-a.V)*t} }

// Split all triangles sharing the edge; retain winding and UV seams.
func SplitEdge(m Mesh, e EdgeID, t float64) (Mesh, int, error) {
	if err := topologyReady(m); err != nil {
		return m, -1, err
	}
	if !finite(t) || t <= .001 || t >= .999 || !edgeExists(m, e) {
		return m, -1, errors.New("Select an edge and interior split")
	}
	out := m.Clone()
	mid := len(out.V)
	out.V = append(out.V, m.V[e[0]].mul(1-t).add(m.V[e[1]].mul(t)))
	for i, f := range m.F {
		ids := [3]int{f.A, f.B, f.C}
		for k, a := range ids {
			j, l := (k+1)%3, (k+2)%3
			b, c := ids[j], ids[l]
			if edgeID(a, b) != e {
				continue
			}
			u, v := bareUV(), bareUV()
			if len(m.UV) > 0 {
				q := m.UV[i]
				s := t
				if a != e[0] {
					s = 1 - t
				}
				p := mixUV(q.Points[k], q.Points[j], s)
				u = FaceUV{q.Texture, [3]UVPoint{q.Points[k], p, q.Points[l]}}
				v = FaceUV{q.Texture, [3]UVPoint{p, q.Points[j], q.Points[l]}}
				out.UV[i] = u
			}
			out.F[i] = Triangle{a, mid, c, f.Color}
			appendFace(&out, Triangle{mid, b, c, f.Color}, v)
			break
		}
	}
	if err := validateAI(out); err != nil {
		return m, -1, err
	}
	return out, mid, nil
}

// Two-edge knife on one triangle, splitting adjacent faces as well.
func KnifeFace(m Mesh, a, b EdgeID) (Mesh, error) {
	if a == b {
		return m, errors.New("Choose two different edges")
	}
	same := false
	for _, f := range m.F {
		aa, bb := false, false
		for _, e := range faceEdges(f) {
			aa = aa || e == a
			bb = bb || e == b
		}
		same = same || aa && bb
	}
	if !same {
		return m, errors.New("Knife edges must share one triangle")
	}
	out, i, err := SplitEdge(m, a, .5)
	if err != nil {
		return m, err
	}
	out, j, err := SplitEdge(out, b, .5)
	if err != nil {
		return m, err
	}
	if !edgeExists(out, edgeID(i, j)) {
		return m, errors.New("Knife chord not created")
	}
	return out, nil
}

func closedMesh(m Mesh) bool { return InspectMesh(m) == (MeshHealth{}) }

// Convex edge bevel: clip the closed convex solid by a plane across a real crease.
// Original face UVs interpolate; the new chamfer is a neutral material.
func BevelConvexEdge(m Mesh, e EdgeID, width float64) (Mesh, error) {
	if err := topologyReady(m); err != nil {
		return m, err
	}
	if !finite(width) || width <= 0 || !edgeExists(m, e) || !closedMesh(m) || len(m.F) > 4000 {
		return m, errors.New("Bevel requires a small closed convex mesh and valid edge")
	}
	if len(Shells(m)) != 1 {
		return m, errors.New("Bevel requires one connected convex shell")
	}
	ns := []Vec{}
	for _, f := range m.F {
		n := faceNormal(m, f)
		for _, v := range m.V {
			if n.dot(v.sub(m.V[f.A])) > 1e-7 {
				return m, errors.New("Concave mesh: convex bevel not applicable")
			}
		}
		for _, k := range faceEdges(f) {
			if k == e {
				ns = append(ns, n)
			}
		}
	}
	if len(ns) != 2 || ns[0].dot(ns[1]) > .999 {
		return m, errors.New("Select a non-coplanar crease edge")
	}
	n := ns[0].add(ns[1]).norm()
	if n.dot(n) < .5 {
		return m, errors.New("Invalid crease")
	}
	limit := n.dot(m.V[e[0]]) - width
	out := m.Clone()
	out.F = nil
	if len(m.UV) > 0 {
		out.UV = []FaceUV{}
	} else {
		out.UV = nil
	}
	cuts := map[EdgeID]int{}
	type corner struct {
		id int
		uv UVPoint
	}
	for i, f := range m.F {
		ids := [3]int{f.A, f.B, f.C}
		q := bareUV()
		if len(m.UV) > 0 {
			q = m.UV[i]
		}
		poly := []corner{}
		for k, a := range ids {
			j := (k + 1) % 3
			b := ids[j]
			da, db := n.dot(m.V[a])-limit, n.dot(m.V[b])-limit
			if math.Abs(da) < 1e-8 || math.Abs(db) < 1e-8 {
				return m, errors.New("Bevel plane touches vertex; adjust width")
			}
			if da < 0 {
				poly = append(poly, corner{a, q.Points[k]})
			}
			if (da < 0) != (db < 0) {
				t := da / (da - db)
				key := edgeID(a, b)
				id, ok := cuts[key]
				if !ok {
					id = len(out.V)
					cuts[key] = id
					out.V = append(out.V, m.V[a].mul(1-t).add(m.V[b].mul(t)))
				}
				poly = append(poly, corner{id, mixUV(q.Points[k], q.Points[j], t)})
			}
		}
		for j := 1; j+1 < len(poly); j++ {
			a, b, c := poly[0], poly[j], poly[j+1]
			appendFace(&out, Triangle{a.id, b.id, c.id, f.Color}, FaceUV{q.Texture, [3]UVPoint{a.uv, b.uv, c.uv}})
		}
	}
	if len(cuts) < 3 {
		return m, errors.New("No valid bevel cap")
	}
	ring := []int{}
	p := Vec{}
	for _, id := range cuts {
		ring = append(ring, id)
		p = p.add(out.V[id])
	}
	p = p.mul(1 / float64(len(ring)))
	r := out.V[ring[0]].sub(p).norm()
	u := n.cross(r)
	sort.Slice(ring, func(i, j int) bool {
		a, b := out.V[ring[i]].sub(p), out.V[ring[j]].sub(p)
		return math.Atan2(a.dot(u), a.dot(r)) < math.Atan2(b.dot(u), b.dot(r))
	})
	mid := len(out.V)
	out.V = append(out.V, p)
	for i, a := range ring {
		appendFace(&out, Triangle{a, ring[(i+1)%len(ring)], mid, neutral}, bareUV())
	}
	compactMesh(&out)
	if err := validateAI(out); err != nil {
		return m, err
	}
	if !closedMesh(out) {
		return m, errors.New("Bevel would create invalid topology")
	}
	return out, nil
}
func compactMesh(m *Mesh) {
	used := make([]bool, len(m.V))
	for _, f := range m.F {
		used[f.A] = true
		used[f.B] = true
		used[f.C] = true
	}
	ids := make([]int, len(m.V))
	v := []Vec{}
	for i, p := range m.V {
		if used[i] {
			ids[i] = len(v)
			v = append(v, p)
		}
	}
	for i, f := range m.F {
		m.F[i].A = ids[f.A]
		m.F[i].B = ids[f.B]
		m.F[i].C = ids[f.C]
	}
	m.V = v
}

// UV vertex editing leaves geometry and other faces intact; no automatic unwrap.
func MoveUVCorner(m *Mesh, face, corner int, du, dv float64) error {
	if face < 0 || face >= len(m.F) || len(m.UV) != len(m.F) || corner < 0 || corner > 2 || !finite(du) || !finite(dv) {
		return errors.New("Select a textured UV corner")
	}
	if m.UV[face].Texture < 0 {
		return errors.New("Face has no texture")
	}
	p := &m.UV[face].Points[corner]
	if math.Abs(p.U+du) > 100 || math.Abs(p.V+dv) > 100 {
		return errors.New("UV outside allowed range")
	}
	p.U += du
	p.V += dv
	return nil
}
func axisVector(a int) Vec { return []Vec{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}[a] }

// Axis constrained movement from projected gizmo direction, independent of camera zoom.
func GizmoDelta(c Camera, w, h, axis int, dx, dy float64) (Vec, bool) {
	if axis < 0 || axis > 2 || w <= 0 || h <= 0 {
		return Vec{}, false
	}
	a, b := project(Vec{}, c, w, h), project(axisVector(axis), c, w, h)
	x, y := b.X-a.X, b.Y-a.Y
	den := x*x + y*y
	if den < 16 || !finite(dx) || !finite(dy) {
		return Vec{}, false
	}
	return axisVector(axis).mul((dx*x + dy*y) / den), true
}

func ScalePartAxis(m Mesh, face, axis int, factor float64) (Mesh, error) {
	if e := validateAI(m); e != nil {
		return m, e
	}
	if axis < 0 || axis > 2 || !finite(factor) || factor <= 0 || factor > 20 {
		return m, errors.New("Invalid axis scale")
	}
	ids, e := ConnectedPart(m, face)
	if e != nil {
		return m, e
	}
	out := m.Clone()
	center := Vec{}
	for _, i := range ids {
		center = center.add(m.V[i])
	}
	center = center.mul(1 / float64(len(ids)))
	a := axisVector(axis)
	for _, i := range ids {
		v := m.V[i]
		out.V[i] = v.add(a.mul(v.sub(center).dot(a) * (factor - 1)))
	}
	if e = validateAI(out); e != nil {
		return m, e
	}
	return out, nil
}
