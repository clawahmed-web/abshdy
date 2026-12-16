package main

import (
	"math"
	"testing"
)

func Test18GPUGeometry(t *testing.T) {
	m := cube13(t, Vec{})
	c := Camera{Yaw: 25, Pitch: 20, Zoom: 1, PanX: 17, PanY: -3}
	bg, g, v := gpuGeometry18(m, c, 640, 480, true)
	if len(bg) != 6 || len(g) != 84 || len(v) == 0 || len(v)%3 != 0 {
		t.Fatal(len(bg), len(g), len(v))
	}
	i := 0
	for _, f := range m.F {
		_, _, o := basis(c.Yaw, c.Pitch)
		if faceNormal(m, f).dot(o) <= 0 {
			continue
		}
		for _, j := range []int{f.A, f.B, f.C} {
			p := project(m.V[j], c, 640, 480)
			if math.Abs(float64(v[i].X)-(p.X/320-1)) > 1e-6 || math.Abs(float64(v[i].Y)-(1-p.Y/240)) > 1e-6 || math.Abs(float64(v[i].Z)) > 1 {
				t.Fatal(v[i], p)
			}
			i++
		}
	}
}
func Test18GPUFallback(t *testing.T) {
	m := cube13(t, Vec{})
	if !GPU18Eligible(m, false, true, false) || GPU18Eligible(m, true, true, false) || GPU18Eligible(m, false, true, true) {
		t.Fatal("mode")
	}
	m, e := UnwrapTriangleAtlas(m)
	if e != nil || !GPU18Eligible(m, false, true, false) || !GPU18Eligible(m, false, false, false) {
		t.Fatal(e)
	}
}
