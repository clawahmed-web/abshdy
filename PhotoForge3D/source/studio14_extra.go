package main

import (
	"bytes"
	"errors"
	"image"
	"image/color"
	"image/png"
	"math"
)

// For strictly separated closed solids, exact union/difference do not need voxelization.
func DetailBoolean(a, b Mesh, op string, res int) (Mesh, error) {
	if op != "union" && op != "difference" && op != "intersection" {
		return a, errors.New("Unknown Boolean")
	}
	for _, m := range []Mesh{a, b} {
		if e := topologyReady(m); e != nil {
			return a, e
		}
		if !closedMesh(m) {
			return a, errors.New("Closed solids required")
		}
	}
	bounds := func(m Mesh) (Vec, Vec) {
		lo, hi := m.V[0], m.V[0]
		for _, v := range m.V {
			lo = vlo(lo, v)
			hi = vhi(hi, v)
		}
		return lo, hi
	}
	al, ah := bounds(a)
	bl, bh := bounds(b)
	if ah.X < bl.X || bh.X < al.X || ah.Y < bl.Y || bh.Y < al.Y || ah.Z < bl.Z || bh.Z < al.Z {
		switch op {
		case "union":
			return PasteRegion(a, RegionCopy{V: b.V, F: b.F, UV: b.UV, Textures: b.Textures}, Vec{}, 1, 0)
		case "difference":
			return a.Clone(), nil
		default:
			return a, errors.New("Solids do not intersect")
		}
	}
	return VoxelBoolean(a, b, op, res)
}

// Multiple convex chamfers; retain selections by coordinates and reject the entire
// operation if an earlier chamfer consumes a selected edge.
func BevelEdges(m Mesh, edges []EdgeID, width float64) (Mesh, error) {
	if len(edges) == 0 || len(edges) > 16 {
		return m, errors.New("Select 1–16 crease edges")
	}
	if e := topologyReady(m); e != nil {
		return m, e
	}
	type pair struct{ a, b Vec }
	ps := []pair{}
	seen := map[EdgeID]bool{}
	for _, e := range edges {
		if !edgeExists(m, e) || seen[e] {
			return m, errors.New("Invalid or duplicate edge")
		}
		seen[e] = true
		ps = append(ps, pair{m.V[e[0]], m.V[e[1]]})
	}
	out := m
	for _, p := range ps {
		a, b := -1, -1
		for i, v := range out.V {
			if dist2(v, p.a) < 1e-16 {
				a = i
			}
			if dist2(v, p.b) < 1e-16 {
				b = i
			}
		}
		if a < 0 || b < 0 {
			return m, errors.New("Adjacent bevel consumes selection; choose separated creases")
		}
		n, e := BevelConvexEdge(out, edgeID(a, b), width)
		if e != nil {
			return m, e
		}
		out = n
	}
	return out, nil
}

// Basic triangle atlas for untextured meshes. Every face gets a padded tile;
// existing textures are rejected, not silently erased. Face colors are retained.
func UnwrapTriangleAtlas(m Mesh) (Mesh, error) {
	if e := topologyReady(m); e != nil {
		return m, e
	}
	if len(m.Layers) > 0 || len(m.F) > 65536 {
		return m, errors.New("Remove photo layers or simplify below 65536 faces first")
	}
	for _, q := range m.UV {
		if q.Texture >= 0 {
			return m, errors.New("Already textured; preserve existing UVs")
		}
	}
	n := int(math.Ceil(math.Sqrt(float64(len(m.F)))))
	tile := min(32, 4096/n)
	if tile < 8 {
		return m, errors.New("Atlas tiles too small")
	}
	size := n * tile
	im := image.NewRGBA(image.Rect(0, 0, size, size))
	out := m.Clone()
	out.UV = make([]FaceUV, len(m.F))
	for i, f := range m.F {
		x, y := (i%n)*tile, (i/n)*tile
		for yy := y; yy < y+tile; yy++ {
			for xx := x; xx < x+tile; xx++ {
				im.SetRGBA(xx, yy, color.RGBA{f.Color.R, f.Color.G, f.Color.B, 255})
			}
		}
		u0, u1 := float64(x+2)/float64(size), float64(x+tile-2)/float64(size)
		v0, v1 := 1-float64(y+tile-2)/float64(size), 1-float64(y+2)/float64(size)
		out.UV[i] = FaceUV{0, [3]UVPoint{{u0, v0}, {u1, v0}, {u0, v1}}}
	}
	var buf bytes.Buffer
	if e := png.Encode(&buf, im); e != nil {
		return m, e
	}
	out.Textures = [][]byte{buf.Bytes()}
	return out, nil
}
