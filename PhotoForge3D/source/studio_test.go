package main

import (
	"bytes"
	"image"
	"reflect"
	"testing"
)

func colorRef(a Angle, c RGB) Ref {
	r := Ref{Angle: a, W: 8, H: 8, Pixels: make([]RGB, 64), Mask: make([]bool, 64)}
	for i := range r.Pixels {
		r.Pixels[i] = c
		r.Mask[i] = i%8 > 0 && i%8 < 7 && i/8 > 0 && i/8 < 7
	}
	return r
}
func TestProjectionPreservesGeometry(t *testing.T) {
	m := testAIShape()
	r, _, e := ProjectColors(m, []Ref{colorRef(angles[0], RGB{255, 20, 5})})
	if e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(m.V, r.V) || len(r.UV) != len(m.F) {
		t.Fatal("geometry changed")
	}
	for i, f := range r.F {
		if f.A != m.F[i].A || f.B != m.F[i].B || f.C != m.F[i].C || f.Color.R != 255 {
			t.Fatal(f)
		}
	}
	if _, _, e := image.Decode(bytes.NewReader(r.Textures[0])); e != nil {
		t.Fatal(e)
	}
	if e := validateAI(r); e != nil {
		t.Fatal(e)
	}
}
func TestProjectionUsesViews(t *testing.T) {
	m := testAIShape()
	r, _, e := ProjectColors(m, []Ref{colorRef(angles[0], RGB{255, 0, 0}), colorRef(angles[2], RGB{0, 255, 0})})
	if e != nil {
		t.Fatal(e)
	}
	if len(r.Textures) != 2 {
		t.Fatal("missing view")
	}
	if r.UV[1].Texture != 0 || r.UV[2].Texture != 1 {
		t.Fatal(r.UV)
	}
}
func TestSculptLocal(t *testing.T) {
	m := testAIShape()
	v := m.V[0]
	m.Sculpt(v, .3, .1, "inflate")
	if m.V[0] == v || m.V[1] != (Vec{1, 0, 0}) {
		t.Fatal(m.V)
	}
}
func TestPaintUV(t *testing.T) {
	m, _, e := ProjectColors(testAIShape(), []Ref{colorRef(angles[0], RGB{255, 0, 0})})
	if e != nil {
		t.Fatal(e)
	}
	n := m.Paint(Vec{}, 2, RGB{5, 60, 100})
	if n != len(m.F) || m.UV[0].Texture != -1 || m.F[0].Color.B != 100 {
		t.Fatal(n)
	}
}
func TestSubdivisionUV(t *testing.T) {
	m, _, e := ProjectColors(testAIShape(), []Ref{colorRef(angles[0], RGB{255, 0, 0})})
	if e != nil {
		t.Fatal(e)
	}
	if e = m.Subdivide(); e != nil {
		t.Fatal(e)
	}
	if len(m.F) != 16 || len(m.V) != 10 || len(m.UV) != 16 {
		t.Fatal(len(m.F), len(m.V), len(m.UV))
	}
}
func TestProjectedGLB(t *testing.T) {
	m, _, e := ProjectColors(testAIShape(), []Ref{colorRef(angles[0], RGB{255, 0, 0})})
	if e != nil {
		t.Fatal(e)
	}
	if e = Export(m, t.TempDir()+"/project.glb"); e != nil {
		t.Fatal(e)
	}
}
