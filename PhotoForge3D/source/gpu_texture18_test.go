package main

import (
	"image"
	"image/color"
	"math"
	"reflect"
	"testing"
)

func Test18TexturedGPUBatches(t *testing.T) {
	m := cube13(t, Vec{})
	var e error
	m, e = UnwrapTriangleAtlas(m)
	if e != nil {
		t.Fatal(e)
	}
	m.UV[0].Texture = -1
	m.Textures = append(m.Textures, m.Textures[0])
	m.UV[1].Texture = 1
	original := m.Clone()
	for _, c := range []Camera{{Yaw: 25, Pitch: 20, Zoom: 1}, {Yaw: 180, Pitch: 0, Zoom: 1}, {Yaw: 90, Pitch: 25, Zoom: 1}} {
		_, _, verts := gpuGeometry18(m, c, 640, 480, true)
		uv, batches, ok := gpuTextureBatches18(m, c, true)
		if !ok || len(verts) != len(uv) || len(batches) == 0 {
			t.Fatal("batch mismatch")
		}
		_, _, o := basis(c.Yaw, c.Pitch)
		at, bi := 0, 0
		for i, f := range m.F {
			if faceNormal(m, f).dot(o) <= 0 {
				continue
			}
			for bi+1 < len(batches) && at >= batches[bi].First+batches[bi].Count {
				bi++
			}
			q := m.UV[i]
			if batches[bi].Texture != q.Texture {
				t.Fatal("texture order changed")
			}
			for k := 0; k < 3; k++ {
				if q.Texture >= 0 {
					if math.Abs(float64(uv[at].U)-q.Points[k].U)>1e-6 || math.Abs(float64(uv[at].V)-(1-q.Points[k].V))>1e-6 {
						t.Fatal("UV orientation changed")
					}
					v := verts[at]
					if v.R != v.G || v.G != v.B {
						t.Fatal("texture tinted by original face color")
					}
				}
				at++
			}
		}
		if at != len(uv) || !reflect.DeepEqual(m, original) {
			t.Fatal("geometry changed")
		}
	}
}
func Test18TextureFallbackBounds(t *testing.T) {
	m, e := UnwrapTriangleAtlas(cube13(t, Vec{}))
	if e != nil || !GPU18Eligible(m, false, true, false) {
		t.Fatal(e)
	}
	m.UV[0].Points[0].U = 1.1
	if GPU18Eligible(m, false, true, false) || !GPU18Eligible(m, false, false, false) {
		t.Fatal("wrapped UV must fall back")
	}
	m.UV[0].Points[0].U = .5
	m.Textures[0] = []byte("invalid")
	if GPU18Eligible(m, false, true, false) {
		t.Fatal("invalid texture accepted")
	}
}
func Test18GPUTextureStraightRGB(t *testing.T) {
	im := image.NewNRGBA(image.Rect(2, 3, 4, 4))
	im.SetNRGBA(2, 3, color.NRGBA{R: 220, G: 30, B: 10, A: 0})
	im.SetNRGBA(3, 3, color.NRGBA{R: 10, G: 30, B: 240, A: 128})
	want := []byte{220, 30, 10, 255, 10, 30, 240, 255}
	if got := gpuRGBA18(im); !reflect.DeepEqual(got, want) {
		t.Fatal(got)
	}
}
