package main

import "math"

// GPU18Eligible restricts accelerated preview to the modes with matching
// rendering semantics. Editing overlays, complex UVs and Studio stay on CPU.
func GPU18Eligible(m Mesh, wire, photo, edit bool) bool {
	if wire || edit || len(m.F) == 0 || len(m.F) > 300000 {
		return false
	}
	if photo {
		return gpuUVEligible18(m)
	}
	return true
}

type gpuVertex18 struct{ X, Y, Z, R, G, B float32 }

// gpuGeometry18 retains the orthographic camera and smooth solid lighting.
// Coordinates are clip-space; larger original Z is nearer the camera.
func gpuGeometry18(m Mesh, c Camera, w, h int, photo bool) ([]gpuVertex18, []gpuVertex18, []gpuVertex18) {
	if w <= 0 || h <= 0 || !finite(c.Zoom) || c.Zoom <= 0 {
		return nil, nil, nil
	}
	r, u, o := basis(c.Yaw, c.Pitch)
	light := o.mul(.7).add(u.mul(.75)).add(r.mul(-.35)).norm()
	scale := float64(min(w, h)) * .36 * c.Zoom
	far := 2.
	for _, v := range m.V {
		far = math.Max(far, math.Abs(v.dot(o))+1)
	}
	point := func(v Vec, col RGB, s float64) gpuVertex18 {
		return gpuVertex18{float32((c.PanX + v.dot(r)*scale) * 2 / float64(w)), float32((-c.PanY + v.dot(u)*scale) * 2 / float64(h)), float32(-v.dot(o) / far), float32(float64(col.R) * s / 255), float32(float64(col.G) * s / 255), float32(float64(col.B) * s / 255)}
	}
	bg := []gpuVertex18{{-1, -1, 0, 44. / 255, 46. / 255, 49. / 255}, {1, -1, 0, 44. / 255, 46. / 255, 49. / 255}, {1, 1, 0, 32. / 255, 34. / 255, 37. / 255}, {-1, -1, 0, 44. / 255, 46. / 255, 49. / 255}, {1, 1, 0, 32. / 255, 34. / 255, 37. / 255}, {-1, 1, 0, 32. / 255, 34. / 255, 37. / 255}}
	grid := make([]gpuVertex18, 0, 84)
	for i := -10; i <= 10; i++ {
		v := float64(i) * .2
		a, b := RGB{57, 64, 74}, RGB{57, 64, 74}
		if i == 0 {
			a = RGB{83, 104, 83}
			b = RGB{136, 82, 75}
		}
		grid = append(grid, point(Vec{v, -2, -1}, a, 1), point(Vec{v, 2, -1}, a, 1), point(Vec{-2, v, -1}, b, 1), point(Vec{2, v, -1}, b, 1))
	}
	normals := smoothNormals(m)
	shade := make([]float64, len(normals))
	for i, n := range normals {
		shade[i] = .58 + .42*math.Max(0, n.dot(light))
	}
	verts := make([]gpuVertex18, 0, len(m.F)*3)
	for fi, f := range m.F {
		if faceNormal(m, f).dot(o) <= 0 {
			continue
		}
		col := f.Color
		if !photo {
			col = RGB{185, 190, 203}
		} else if len(m.UV) == len(m.F) && m.UV[fi].Texture >= 0 {
			col = RGB{255, 255, 255}
		}
		for _, i := range []int{f.A, f.B, f.C} {
			verts = append(verts, point(m.V[i], col, shade[i]))
		}
	}
	return bg, grid, verts
}
