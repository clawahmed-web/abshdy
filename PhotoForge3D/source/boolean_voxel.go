package main

import (
	"errors"
	"math"
	"sort"
)

// VoxelBoolean is a bounded approximate solid Boolean, rebuilding geometry
// at a shared grid resolution. No UV transfer; callers must confirm remeshing.
func VoxelBoolean(a, b Mesh, op string, res int) (Mesh, error) {
	if op != "union" && op != "difference" && op != "intersection" {
		return a, errors.New("Unknown Boolean")
	}
	if res < 16 || res > 96 {
		return a, errors.New("Resolution must be 16–96")
	}
	for _, m := range []Mesh{a, b} {
		if e := validateAI(m); e != nil {
			return a, e
		}
		if !closedMesh(m) || len(m.F) > 100000 {
			return a, errors.New("Boolean requires closed oriented meshes <=100k triangles each")
		}
	}
	lo, hi := a.V[0], a.V[0]
	for _, m := range []Mesh{a, b} {
		for _, v := range m.V {
			lo = vlo(lo, v)
			hi = vhi(hi, v)
		}
	}
	d := hi.sub(lo)
	step := math.Max(d.X, math.Max(d.Y, d.Z)) / float64(res-2)
	if step < 1e-9 {
		return a, errors.New("Degenerate bounds")
	}
	lo = lo.sub(Vec{step, step, step})
	n := [3]int{int(math.Ceil(d.X/step)) + 2, int(math.Ceil(d.Y/step)) + 2, int(math.Ceil(d.Z/step)) + 2}
	nx, ny, nz := n[0], n[1], n[2]
	idx := func(x, y, z int) int { return (z*ny+y)*nx + x }
	occupancy := func(m Mesh) []bool {
		rows := make([][]float64, ny*nz)
		for _, f := range m.F {
			p, q, r := m.V[f.A], m.V[f.B], m.V[f.C]
			den := (q.Y-p.Y)*(r.Z-p.Z) - (q.Z-p.Z)*(r.Y-p.Y)
			if math.Abs(den) < 1e-14 {
				continue
			}
			y0 := max(0, int(math.Floor((math.Min(p.Y, math.Min(q.Y, r.Y))-lo.Y)/step)))
			y1 := min(ny-1, int(math.Ceil((math.Max(p.Y, math.Max(q.Y, r.Y))-lo.Y)/step)))
			z0 := max(0, int(math.Floor((math.Min(p.Z, math.Min(q.Z, r.Z))-lo.Z)/step)))
			z1 := min(nz-1, int(math.Ceil((math.Max(p.Z, math.Max(q.Z, r.Z))-lo.Z)/step)))
			for z := z0; z <= z1; z++ {
				zz := lo.Z + (float64(z)+.500037)*step
				for y := y0; y <= y1; y++ {
					yy := lo.Y + (float64(y)+.500019)*step
					u := ((yy-p.Y)*(r.Z-p.Z) - (zz-p.Z)*(r.Y-p.Y)) / den
					v := ((q.Y-p.Y)*(zz-p.Z) - (q.Z-p.Z)*(yy-p.Y)) / den
					if u >= 0 && v >= 0 && u+v <= 1 {
						rows[z*ny+y] = append(rows[z*ny+y], p.X+u*(q.X-p.X)+v*(r.X-p.X))
					}
				}
			}
		}
		out := make([]bool, nx*ny*nz)
		for z := 0; z < nz; z++ {
			for y := 0; y < ny; y++ {
				r := rows[z*ny+y]
				sort.Float64s(r)
				for x := 0; x < nx; x++ {
					xx := lo.X + (float64(x)+.5)*step
					k := sort.SearchFloat64s(r, xx)
					out[idx(x, y, z)] = k%2 == 1
				}
			}
		}
		return out
	}
	if int64(len(a.F)+len(b.F))*int64(ny)*int64(nz) > 800000000 {
		return a, errors.New("Boolean workload too large; reduce grid or simplify")
	}
	aa, bb := occupancy(a), occupancy(b)
	for i := range aa {
		switch op {
		case "union":
			aa[i] = aa[i] || bb[i]
		case "difference":
			aa[i] = aa[i] && !bb[i]
		case "intersection":
			aa[i] = aa[i] && bb[i]
		}
	}
	inside := func(x, y, z int) bool {
		return x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz && aa[idx(x, y, z)]
	}
	out := Mesh{}
	ids := map[[3]int]int{}
	vert := func(x, y, z int) int {
		k := [3]int{x, y, z}
		if i, ok := ids[k]; ok {
			return i
		}
		i := len(out.V)
		ids[k] = i
		out.V = append(out.V, lo.add(Vec{float64(x) * step, float64(y) * step, float64(z) * step}))
		return i
	}
	dirs := [][3]int{{-1, 0, 0}, {1, 0, 0}, {0, -1, 0}, {0, 1, 0}, {0, 0, -1}, {0, 0, 1}}
	quads := [][4][3]int{{{0, 0, 0}, {0, 0, 1}, {0, 1, 1}, {0, 1, 0}}, {{1, 0, 0}, {1, 1, 0}, {1, 1, 1}, {1, 0, 1}}, {{0, 0, 0}, {1, 0, 0}, {1, 0, 1}, {0, 0, 1}}, {{0, 1, 0}, {0, 1, 1}, {1, 1, 1}, {1, 1, 0}}, {{0, 0, 0}, {0, 1, 0}, {1, 1, 0}, {1, 0, 0}}, {{0, 0, 1}, {1, 0, 1}, {1, 1, 1}, {0, 1, 1}}}
	for z := 0; z < nz; z++ {
		for y := 0; y < ny; y++ {
			for x := 0; x < nx; x++ {
				if !inside(x, y, z) {
					continue
				}
				for j, d := range dirs {
					if inside(x+d[0], y+d[1], z+d[2]) {
						continue
					}
					v := [4]int{}
					for k, p := range quads[j] {
						v[k] = vert(x+p[0], y+p[1], z+p[2])
					}
					out.F = append(out.F, Triangle{v[0], v[1], v[2], neutral}, Triangle{v[0], v[2], v[3], neutral})
				}
			}
		}
	}
	if len(out.F) == 0 {
		return a, errors.New("Boolean result empty; original retained")
	}
	if e := validateAI(out); e != nil {
		return a, e
	}
	if !closedMesh(out) {
		return a, errors.New("Voxel result non-manifold; try another resolution or placement")
	}
	return out, nil
}
