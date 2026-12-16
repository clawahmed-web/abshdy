package main

import (
	"errors"
	"fmt"
	"math"
)

// AttachPaintedMesh uses triangle/corner correspondence rather than projecting
// the reference image. A changed topology or coordinate frame is rejected.
func AttachPaintedMesh(target, donor Mesh) (Mesh, error) {
	if e := validateAI(target); e != nil {
		return target, e
	}
	if e := RequireNeuralTexture(donor); e != nil {
		return target, e
	}
	if len(target.F) != len(donor.F) || len(target.F) > 600000 {
		return target, errors.New("Painted mesh triangle count changed")
	}
	type key [3]int64
	type tri [3]key
	quant := func(v Vec) key {
		return key{int64(math.Round(v.X * 1e5)), int64(math.Round(v.Y * 1e5)), int64(math.Round(v.Z * 1e5))}
	}
	less := func(a, b key) bool {
		for i := range a {
			if a[i] != b[i] {
				return a[i] < b[i]
			}
		}
		return false
	}
	corners := func(m Mesh, f Triangle) tri { return tri{quant(m.V[f.A]), quant(m.V[f.B]), quant(m.V[f.C])} }
	sorted := func(k tri) tri {
		if less(k[1], k[0]) {
			k[0], k[1] = k[1], k[0]
		}
		if less(k[2], k[1]) {
			k[1], k[2] = k[2], k[1]
		}
		if less(k[1], k[0]) {
			k[0], k[1] = k[1], k[0]
		}
		return k
	}
	index := map[tri]int{}
	for i, f := range donor.F {
		k := sorted(corners(donor, f))
		if _, ok := index[k]; ok || k[0] == k[1] || k[1] == k[2] {
			return target, errors.New("Ambiguous painted triangle correspondence")
		}
		index[k] = i
	}
	s := &SurfaceMaterial{Name: "Neural paint / existing mesh", Visible: true, UV: make([]FaceUV, len(target.F)), Colors: make([]RGB, len(target.F)), Mask: make([]bool, len(target.F)), Textures: append([][]byte(nil), donor.Textures...)}
	seen := map[int]bool{}
	for i, f := range target.F {
		a := corners(target, f)
		j, ok := index[sorted(a)]
		if !ok || seen[j] {
			return target, fmt.Errorf("Paint geometry differs at triangle %d; original retained", i)
		}
		seen[j] = true
		b := corners(donor, donor.F[j])
		q := donor.UV[j]
		if q.Texture < 0 || math.Abs((q.Points[1].U-q.Points[0].U)*(q.Points[2].V-q.Points[0].V)-(q.Points[1].V-q.Points[0].V)*(q.Points[2].U-q.Points[0].U)) < 1e-15 {
			return target, errors.New("Paint output contains untextured faces")
		}
		uv := FaceUV{Texture: q.Texture}
		for k, p := range a {
			for l, v := range b {
				if p == v {
					uv.Points[k] = q.Points[l]
				}
			}
		}
		s.UV[i] = uv
		s.Colors[i] = donor.F[j].Color
		s.Mask[i] = true
	}
	out := target.Clone()
	out.Surface = s
	return out, validateAI(out)
}
