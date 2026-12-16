package main

import (
	"image/png"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func TestFourViewsColorAndGeometry(t *testing.T) {
	m, _, e := TransferMaterial(testAIShape(), donorFixture())
	if e != nil {
		t.Fatal(e)
	}
	before := m.Clone()
	v, e := FourViews(m, 160, true)
	if e != nil {
		t.Fatal(e)
	}
	g, e := FourViews(m, 160, false)
	if e != nil {
		t.Fatal(e)
	}
	for i := range v {
		if reflect.DeepEqual(v[i].Pix, g[i].Pix) {
			t.Fatal("missing color", i)
		}
	}
	if !reflect.DeepEqual(m, before) {
		t.Fatal("source changed")
	}
	p := filepath.Join(t.TempDir(), "views.png")
	if e = SaveFourViews(m, p, true); e != nil {
		t.Fatal(e)
	}
	f, _ := os.Open(p)
	defer f.Close()
	im, e := png.Decode(f)
	if e != nil || im.Bounds().Dx() != 1280 || im.Bounds().Dy() != 1280 {
		t.Fatal(e)
	}
}
func TestDragTransform(t *testing.T) {
	m := testAIShape()
	b := m.Clone()
	c := Camera{Zoom: 1}
	if !DragTransform(&m, c, 400, 400, "move", 0, 36, 0) || m.V[0].X <= 0 || m.V[1] != b.V[1] {
		t.Fatal(m.V)
	}
	if DragTransform(&m, c, 400, 400, "rotate", 0, 2, 0) {
		t.Fatal("rotated vertex")
	}
	if !DragTransform(&m, c, 400, 400, "scale", -1, 20, 0) || m.V[1].X <= b.V[1].X {
		t.Fatal("scale")
	}
}

// Reproducible multi-reference demo. This is a local projection test, not an AI result.
func TestFourViewDemo(t *testing.T) {
	dir := os.Getenv("PF_PREVIEW_DIR")
	if dir == "" {
		return
	}
	var refs []Ref
	for i, n := range []string{"Front", "Right", "Back"} {
		r, e := LoadRef("../Samples/"+n+".png", angles[i])
		if e != nil {
			t.Fatal(e)
		}
		refs = append(refs, r)
	}
	m, e := Generate(refs, 48)
	if e != nil {
		t.Fatal(e)
	}
	m.Smooth()
	m.Smooth()
	for _, r := range refs {
		l, e := NewPhotoLayer(r)
		if e != nil {
			t.Fatal(e)
		}
		m.Layers = append(m.Layers, l)
	}
	m.EstimateMissing = true
	if e = SaveFourViews(m, filepath.Join(dir, "demo_color.png"), true); e != nil {
		t.Fatal(e)
	}
	if e = SaveFourViews(m, filepath.Join(dir, "demo_gray.png"), false); e != nil {
		t.Fatal(e)
	}
	t.Logf("demo mesh %d vertices %d faces; three input images; local color estimation", len(m.V), len(m.F))
}
