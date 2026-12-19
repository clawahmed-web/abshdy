package main

import (
	"errors"
	"math"
)

var neutral = RGB{185, 190, 203}

func topologyReady(m Mesh) error {
	if m.Surface != nil {
		return errors.New("Bake or remove 3D material before topology edits")
	}
	return validateAI(m)
}
func finite(x float64) bool             { return !math.IsNaN(x) && !math.IsInf(x, 0) }
func faceCenter(m Mesh, f Triangle) Vec { return m.V[f.A].add(m.V[f.B]).add(m.V[f.C]).mul(1. / 3) }

// PickFace uses the nearest visible triangle, not a screen-space vertex guess.
func PickFace(m Mesh, c Camera, w, h int, x, y float64) (int, Vec, bool) {
	if w <= 0 || h <= 0 {
		return -1, Vec{}, false
	}
	p := make([]Point, len(m.V))
	for i, v := range m.V {
		p[i] = project(v, c, w, h)
	}
	_, _, o := basis(c.Yaw, c.Pitch)
	best := math.Inf(-1)
	id := -1
	hit := Vec{}
	edge := func(a, b Point, x, y float64) float64 { return (x-a.X)*(b.Y-a.Y) - (y-a.Y)*(b.X-a.X) }
	for i, f := range m.F {
		a, b, d := p[f.A], p[f.B], p[f.C]
		if faceNormal(m, f).dot(o) <= 0 {
			continue
		}
		area := edge(a, b, d.X, d.Y)
		if math.Abs(area) < 1e-9 {
			continue
		}
		u, v := edge(b, d, x, y)/area, edge(d, a, x, y)/area
		z := 1 - u - v
		if u < 0 || v < 0 || z < 0 {
			continue
		}
		depth := u*a.Z + v*b.Z + z*d.Z
		if depth > best {
			best = depth
			id = i
			hit = m.V[f.A].mul(u).add(m.V[f.B].mul(v)).add(m.V[f.C].mul(z))
		}
	}
	return id, hit, id >= 0
}
func appendFace(m *Mesh, f Triangle, uv FaceUV) {
	m.F = append(m.F, f)
	if m.UV != nil {
		m.UV = append(m.UV, uv)
	}
}
func bareUV() FaceUV { return FaceUV{Texture: -1} }

// FaceStep replaces one triangular face by a cap and six side triangles. Inset,
// normal extrusion and an inset/extrude chamfer share a topology-safe operation.
// This is triangle-local, not a general edge bevel or Boolean.
func FaceStep(m Mesh, id int, inset, height float64) (Mesh, error) {
	if e := topologyReady(m); e != nil {
		return m, e
	}
	if id < 0 || id >= len(m.F) || !finite(inset) || !finite(height) || inset < 0 || inset >= .95 || math.Abs(height) > 10 || (inset == 0 && height == 0) {
		return m, errors.New("Select a face and a valid step")
	}
	f := m.F[id]
	n := faceNormal(m, f)
	if n.dot(n) < .5 {
		return m, errors.New("Degenerate face")
	}
	center := faceCenter(m, f)
	old := [3]int{f.A, f.B, f.C}
	out := m.Clone()
	var ids [3]int
	uv := bareUV()
	if len(m.UV) > 0 {
		uv = m.UV[id]
	}
	for k, i := range old {
		ids[k] = len(out.V)
		out.V = append(out.V, center.add(m.V[i].sub(center).mul(1-inset)).add(n.mul(height)))
	}
	out.F[id] = Triangle{ids[0], ids[1], ids[2], f.Color}
	if len(out.UV) > 0 && inset > 0 {
		q := uv.Points
		u, v := (q[0].U+q[1].U+q[2].U)/3, (q[0].V+q[1].V+q[2].V)/3
		for k, p := range q {
			out.UV[id].Points[k] = UVPoint{u + (p.U-u)*(1-inset), v + (p.V-v)*(1-inset)}
		}
	}
	for i, a := range old {
		j := (i + 1) % 3
		b := old[j]
		appendFace(&out, Triangle{a, b, ids[j], f.Color}, bareUV())
		appendFace(&out, Triangle{a, ids[j], ids[i], f.Color}, bareUV())
	}
	if e := validateAI(out); e != nil {
		return m, e
	}
	return out, nil
}

// CloneRegion copies the selected ball's triangles and their source UVs. Open
// patches remain open; this is a separate shell, not a watertight union.
type RegionCopy struct {
	V        []Vec
	F        []Triangle
	UV       []FaceUV
	Textures [][]byte
}

func CopyRegion(m Mesh, p Vec, r float64) (RegionCopy, error) {
	var out RegionCopy
	if e := topologyReady(m); e != nil {
		return out, e
	}
	if !finite(r) || r <= 0 {
		return out, errors.New("Invalid clone radius")
	}
	ids := map[int]int{}
	out.Textures = append([][]byte(nil), m.Textures...)
	for i, f := range m.F {
		if dist2(faceCenter(m, f), p) > r*r {
			continue
		}
		vs := [3]int{f.A, f.B, f.C}
		for k, v := range vs {
			j, ok := ids[v]
			if !ok {
				j = len(out.V)
				ids[v] = j
				out.V = append(out.V, m.V[v].sub(p))
			}
			vs[k] = j
		}
		out.F = append(out.F, Triangle{vs[0], vs[1], vs[2], f.Color})
		if len(m.UV) > 0 {
			out.UV = append(out.UV, m.UV[i])
		}
	}
	if len(out.F) == 0 {
		return RegionCopy{}, errors.New("No faces in clone radius")
	}
	return out, nil
}
func PasteRegion(m Mesh, c RegionCopy, p Vec, scale, deg float64) (Mesh, error) {
	if len(m.V) > 0 {
		if e := topologyReady(m); e != nil {
			return m, e
		}
	}
	if len(c.F) == 0 || !finite(scale) || scale <= 0 || scale > 20 || !finite(deg) {
		return m, errors.New("Copy a region first / invalid transform")
	}
	if len(c.UV) != 0 && len(c.UV) != len(c.F) {
		return m, errors.New("Invalid clone UV")
	}
	out := m.Clone()
	offset := len(out.V)
	a := deg * math.Pi / 180
	cs, sn := math.Cos(a), math.Sin(a)
	if len(c.UV) > 0 && len(out.UV) == 0 {
		out.UV = make([]FaceUV, len(out.F))
		for i := range out.UV {
			out.UV[i] = bareUV()
		}
	}
	tex := len(out.Textures)
	if len(c.UV) > 0 {
		out.Textures = append(out.Textures, c.Textures...)
	}
	for _, v := range c.V {
		v = v.mul(scale)
		out.V = append(out.V, p.add(Vec{cs*v.X - sn*v.Y, sn*v.X + cs*v.Y, v.Z}))
	}
	for i, f := range c.F {
		uv := bareUV()
		if len(c.UV) > 0 {
			uv = c.UV[i]
			if uv.Texture >= 0 {
				uv.Texture += tex
			}
		}
		appendFace(&out, Triangle{f.A + offset, f.B + offset, f.C + offset, f.Color}, uv)
	}
	if e := validateAI(out); e != nil {
		return m, e
	}
	return out, nil
}

// Primitive meshes are closed, outward-wound shells with independent geometry.
func Primitive(kind string) (RegionCopy, error) {
	c := RegionCopy{}
	add := func(a, b, d int) { c.F = append(c.F, Triangle{a, b, d, neutral}) }
	switch kind {
	case "cube":
		c.V = []Vec{{-1, -1, -1}, {1, -1, -1}, {1, 1, -1}, {-1, 1, -1}, {-1, -1, 1}, {1, -1, 1}, {1, 1, 1}, {-1, 1, 1}}
		for _, f := range [][4]int{{0, 3, 2, 1}, {4, 5, 6, 7}, {0, 1, 5, 4}, {1, 2, 6, 5}, {2, 3, 7, 6}, {3, 0, 4, 7}} {
			add(f[0], f[1], f[2])
			add(f[0], f[2], f[3])
		}
	case "sphere", "cylinder":
		const n = 32
		rings := 15
		if kind == "cylinder" {
			rings = 2
		}
		for i := 0; i < rings; i++ {
			z, rr := 0., 1.
			if kind == "sphere" {
				a := -math.Pi/2 + math.Pi*float64(i+1)/float64(rings+1)
				z, rr = math.Sin(a), math.Cos(a)
			} else {
				z = float64(2*i - 1)
			}
			for j := 0; j < n; j++ {
				a := 2 * math.Pi * float64(j) / n
				c.V = append(c.V, Vec{rr * math.Cos(a), rr * math.Sin(a), z})
			}
		}
		for i := 0; i < rings-1; i++ {
			for j := 0; j < n; j++ {
				a, b := i*n+j, i*n+(j+1)%n
				add(a, b, b+n)
				add(a, b+n, a+n)
			}
		}
		bot := len(c.V)
		c.V = append(c.V, Vec{0, 0, -1}, Vec{0, 0, 1})
		for j := 0; j < n; j++ {
			k := (j + 1) % n
			add(bot, k, j)
			add(bot+1, (rings-1)*n+j, (rings-1)*n+k)
		}
	case "torus":
		const n = 40
		const k = 16
		for i := 0; i < n; i++ {
			a := 2 * math.Pi * float64(i) / n
			for j := 0; j < k; j++ {
				b := 2 * math.Pi * float64(j) / k
				r := .72 + .28*math.Cos(b)
				c.V = append(c.V, Vec{r * math.Cos(a), r * math.Sin(a), .28 * math.Sin(b)})
			}
		}
		for i := 0; i < n; i++ {
			for j := 0; j < k; j++ {
				a, b, d, e := i*k+j, ((i+1)%n)*k+j, ((i+1)%n)*k+(j+1)%k, i*k+(j+1)%k
				add(a, b, d)
				add(a, d, e)
			}
		}
	case "keyring":
		// A vertical, closed keychain loop with a clear through-hole.
		// The loop is intentionally a separate shell when placed on a model.
		const n = 64
		const k = 12
		for i := 0; i < n; i++ {
			a := 2 * math.Pi * float64(i) / n
			for j := 0; j < k; j++ {
				b := 2 * math.Pi * float64(j) / k
				r := .82 + .12*math.Cos(b)
				c.V = append(c.V, Vec{r * math.Cos(a), .12 * math.Sin(b), r * math.Sin(a)})
			}
		}
		for i := 0; i < n; i++ {
			for j := 0; j < k; j++ {
				a, b, d, e := i*k+j, ((i+1)%n)*k+j, ((i+1)%n)*k+(j+1)%k, i*k+(j+1)%k
				// This parameterization has the opposite orientation to the horizontal torus.
				add(a, d, b)
				add(a, e, d)
			}
		}
	default:
		return c, errors.New("Unknown primitive")
	}
	return c, nil
}

type MeshHealth struct{ Boundary, NonManifold, Degenerate, ReversedEdges int }

func InspectMesh(m Mesh) MeshHealth {
	type use struct{ n, dir int }
	edges := map[[2]int]use{}
	h := MeshHealth{}
	for _, f := range m.F {
		if m.V[f.B].sub(m.V[f.A]).cross(m.V[f.C].sub(m.V[f.A])).dot(m.V[f.B].sub(m.V[f.A]).cross(m.V[f.C].sub(m.V[f.A]))) < 1e-20 {
			h.Degenerate++
		}
		for _, e := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
			k := [2]int{min(e[0], e[1]), max(e[0], e[1])}
			v := edges[k]
			v.n++
			if e[0] < e[1] {
				v.dir++
			} else {
				v.dir--
			}
			edges[k] = v
		}
	}
	for _, v := range edges {
		if v.n == 1 {
			h.Boundary++
		}
		if v.n > 2 {
			h.NonManifold++
		}
		if v.n == 2 && v.dir != 0 {
			h.ReversedEdges++
		}
	}
	return h
}

// Weld only nearby vertices. Reject results that introduce nonmanifold edges,
// duplicate/degenerate faces or new inconsistent winding. UV corners stay put.
func WeldNear(m Mesh, eps float64) (Mesh, int, error) {
	if e := topologyReady(m); e != nil {
		return m, 0, e
	}
	if !finite(eps) || eps < 1e-8 || eps > .1 {
		return m, 0, errors.New("Invalid weld distance")
	}
	out := m.Clone()
	out.V = nil
	cells := map[[3]int][]int{}
	ids := make([]int, len(m.V))
	key := func(v Vec) [3]int {
		return [3]int{int(math.Floor(v.X / eps)), int(math.Floor(v.Y / eps)), int(math.Floor(v.Z / eps))}
	}
	for i, v := range m.V {
		k := key(v)
		best := eps * eps
		id := -1
		for x := -1; x <= 1; x++ {
			for y := -1; y <= 1; y++ {
				for z := -1; z <= 1; z++ {
					for _, j := range cells[[3]int{k[0] + x, k[1] + y, k[2] + z}] {
						d := dist2(v, out.V[j])
						if d <= best {
							best = d
							id = j
						}
					}
				}
			}
		}
		if id < 0 {
			id = len(out.V)
			out.V = append(out.V, v)
			cells[k] = append(cells[k], id)
		}
		ids[i] = id
	}
	for i, f := range out.F {
		out.F[i].A = ids[f.A]
		out.F[i].B = ids[f.B]
		out.F[i].C = ids[f.C]
	}
	if e := validateAI(out); e != nil {
		return m, 0, e
	}
	before, after := InspectMesh(m), InspectMesh(out)
	if after.NonManifold > before.NonManifold || after.Degenerate > before.Degenerate || after.ReversedEdges > before.ReversedEdges {
		return m, 0, errors.New("Weld would damage topology")
	}
	seen := map[[3]int]bool{}
	for _, f := range out.F {
		a, b, c := f.A, f.B, f.C
		if a > b {
			a, b = b, a
		}
		if b > c {
			b, c = c, b
		}
		if a > b {
			a, b = b, a
		}
		k := [3]int{a, b, c}
		if seen[k] {
			return m, 0, errors.New("Weld would create duplicate faces")
		}
		seen[k] = true
	}
	return out, len(m.V) - len(out.V), nil
}

// Fill one simple convex boundary loop. Complex holes are rejected.
func FillHole(m Mesh) (Mesh, error) {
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
	next := map[int]int{}
	inc := map[int]int{}
	start := len(m.V)
	for _, v := range edges {
		if v.n > 2 {
			return m, errors.New("Non-manifold mesh")
		}
		if v.n == 1 {
			if _, ok := next[v.b]; ok {
				return m, errors.New("Branched hole")
			}
			next[v.b] = v.a
			inc[v.a]++
			start = min(start, v.b)
		}
	}
	if len(next) < 3 {
		return m, errors.New("No open hole")
	}
	for a := range next {
		if inc[a] != 1 {
			return m, errors.New("Open boundary chain")
		}
	}
	loop := []int{start}
	for a := next[start]; a != start; a = next[a] {
		if len(loop) >= len(next) {
			return m, errors.New("Invalid loop")
		}
		loop = append(loop, a)
	}
	if len(loop) != len(next) {
		return m, errors.New("Multiple holes: isolate one first")
	}
	p := Vec{}
	for _, i := range loop {
		p = p.add(m.V[i])
	}
	p = p.mul(1 / float64(len(loop)))
	n := Vec{}
	for j, i := range loop {
		n = n.add(m.V[i].sub(p).cross(m.V[loop[(j+1)%len(loop)]].sub(p)))
	}
	n = n.norm()
	for j, i := range loop {
		if m.V[i].sub(p).cross(m.V[loop[(j+1)%len(loop)]].sub(p)).dot(n) <= 1e-10 {
			return m, errors.New("Complex or degenerate hole")
		}
	}
	out := m.Clone()
	id := len(out.V)
	out.V = append(out.V, p)
	for j, i := range loop {
		appendFace(&out, Triangle{i, loop[(j+1)%len(loop)], id, neutral}, bareUV())
	}
	if e := validateAI(out); e != nil {
		return m, e
	}
	return out, nil
}

// Adjust only the cap center and rim following the conservative repair. Other
// vertices are unchanged. No claim of self-intersection-free remeshing.
func RelaxCap(m *Mesh, strength float64) bool {
	if len(m.V) < 4 || !finite(strength) || strength < 0 || strength > 0.5 {
		return false
	}
	id := len(m.V) - 1
	rim := map[int]bool{}
	for _, f := range m.F {
		if f.C == id {
			rim[f.A] = true
			rim[f.B] = true
		}
	}
	if len(rim) < 3 {
		return false
	}
	old := append([]Vec(nil), m.V...)
	sum := map[int]Vec{}
	count := map[int]int{}
	for _, f := range m.F {
		for _, e := range [][2]int{{f.A, f.B}, {f.B, f.C}, {f.C, f.A}} {
			for k := 0; k < 2; k++ {
				a, b := e[k], e[1-k]
				if rim[a] && b != id {
					sum[a] = sum[a].add(old[b])
					count[a]++
				}
			}
		}
	}
	p := Vec{}
	for a := range rim {
		if count[a] > 0 {
			m.V[a] = old[a].mul(1 - strength).add(sum[a].mul(strength / float64(count[a])))
		}
		p = p.add(m.V[a])
	}
	m.V[id] = p.mul(1 / float64(len(rim)))
	return true
}

// FaceUVEdit changes existing surface/base UVs, without modifying geometry.
func FaceUVEdit(m *Mesh, id int, du, dv, scale, deg float64) error {
	if id < 0 || id >= len(m.F) || !finite(du) || !finite(dv) || !finite(scale) || scale <= 0 || scale > 20 || !finite(deg) {
		return errors.New("Select a textured face")
	}
	var u *FaceUV
	if m.Surface != nil && m.Surface.UV[id].Texture >= 0 {
		u = &m.Surface.UV[id]
	} else if len(m.UV) == len(m.F) && m.UV[id].Texture >= 0 {
		u = &m.UV[id]
	} else {
		return errors.New("Selected face has no UV texture")
	}
	p := u.Points
	cx, cy := (p[0].U+p[1].U+p[2].U)/3, (p[0].V+p[1].V+p[2].V)/3
	a := deg * math.Pi / 180
	cs, sn := math.Cos(a), math.Sin(a)
	for i, v := range p {
		x, y := (v.U-cx)*scale, (v.V-cy)*scale
		u.Points[i] = UVPoint{cx + x*cs - y*sn + du, cy + x*sn + y*cs + dv}
	}
	return nil
}

// ConnectedPart returns a face-connected (shared vertex) shell. This lets the
// user reposition a newly cloned/added part without moving the base model.
func ConnectedPart(m Mesh, face int) ([]int, error) {
	if face < 0 || face >= len(m.F) {
		return nil, errors.New("Select a face on the part")
	}
	byVertex := make([][]int, len(m.V))
	for i, f := range m.F {
		for _, v := range []int{f.A, f.B, f.C} {
			byVertex[v] = append(byVertex[v], i)
		}
	}
	seenF := make([]bool, len(m.F))
	seenV := make([]bool, len(m.V))
	q := []int{face}
	seenF[face] = true
	ids := []int{}
	for k := 0; k < len(q); k++ {
		f := m.F[q[k]]
		for _, v := range []int{f.A, f.B, f.C} {
			if seenV[v] {
				continue
			}
			seenV[v] = true
			ids = append(ids, v)
			for _, j := range byVertex[v] {
				if !seenF[j] {
					seenF[j] = true
					q = append(q, j)
				}
			}
		}
	}
	return ids, nil
}

// TransformPart rotates about the component centroid, and preserves every UV
// and material association. Rotation axis 0=X,1=Y,2=Z.
func TransformPart(m Mesh, face int, offset Vec, scale, deg float64, axis int) (Mesh, error) {
	if e := validateAI(m); e != nil {
		return m, e
	}
	if !finite(scale) || scale <= 0 || scale > 20 || !finite(deg) || axis < 0 || axis > 2 {
		return m, errors.New("Invalid part transform")
	}
	ids, e := ConnectedPart(m, face)
	if e != nil {
		return m, e
	}
	out := m.Clone()
	p := Vec{}
	for _, i := range ids {
		p = p.add(m.V[i])
	}
	p = p.mul(1 / float64(len(ids)))
	a := deg * math.Pi / 180
	cs, sn := math.Cos(a), math.Sin(a)
	for _, i := range ids {
		v := m.V[i].sub(p).mul(scale)
		switch axis {
		case 0:
			v = Vec{v.X, cs*v.Y - sn*v.Z, sn*v.Y + cs*v.Z}
		case 1:
			v = Vec{cs*v.X + sn*v.Z, v.Y, -sn*v.X + cs*v.Z}
		case 2:
			v = Vec{cs*v.X - sn*v.Y, sn*v.X + cs*v.Y, v.Z}
		}
		out.V[i] = p.add(v).add(offset)
	}
	if e := validateAI(out); e != nil {
		return m, e
	}
	return out, nil
}
