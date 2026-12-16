package main

import (
	"bytes"
	"encoding/json"
	"image"
	"image/color"
	"image/png"
	"reflect"
	"testing"
)

func donorFixture() Mesh {
	m := testAIShape()
	m.UV = make([]FaceUV, len(m.F))
	for i := range m.F {
		im := image.NewRGBA(image.Rect(0, 0, 32, 32))
		c := color.RGBA{uint8(40 + 40*i), uint8(200 - 30*i), 40, 255}
		for y := 0; y < 32; y++ {
			for x := 0; x < 32; x++ {
				im.SetRGBA(x, y, c)
			}
		}
		var b bytes.Buffer
		png.Encode(&b, im)
		m.Textures = append(m.Textures, b.Bytes())
		m.UV[i] = FaceUV{i, [3]UVPoint{{0, 0}, {1, 0}, {0, 1}}}
		m.F[i].Color = RGB{c.R, c.G, c.B}
	}
	return m
}
func TestSurfaceSeparateAndHide(t *testing.T) {
	m := donorFixture()
	out, e := SeparateMaterial(m)
	if e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(out.V, m.V) || len(out.Textures) != 0 {
		t.Fatal("base geometry or textures")
	}
	v := ComposeSurface(out)
	if !reflect.DeepEqual(v.UV, m.UV) || !reflect.DeepEqual(v.F, m.F) {
		t.Fatal("material changed")
	}
	out.Surface.Visible = false
	v = ComposeSurface(out)
	if len(v.Textures) != 0 || v.F[0].Color != (RGB{185, 190, 203}) {
		t.Fatal("hidden material still visible")
	}
}
func TestSurfaceTransferAllDirections(t *testing.T) {
	base := testAIShape()
	donor := donorFixture()
	before := base.Clone()
	out, n, e := TransferMaterial(base, donor)
	if e != nil || n != len(base.F) {
		t.Fatal(n, e)
	}
	if !reflect.DeepEqual(base, before) || !reflect.DeepEqual(out.V, base.V) || !reflect.DeepEqual(out.F, base.F) {
		t.Fatal("base changed")
	}
	composed := ComposeSurface(out)
	for i, f := range composed.F {
		if f.Color != donor.F[i].Color || composed.UV[i].Texture != i {
			t.Fatal("different sides lost", i)
		}
	}
}
func TestSurfaceTransferRejectMisaligned(t *testing.T) {
	base := testAIShape()
	d := donorFixture()
	d.Transform(Vec{3, 0, 0}, 1, 0)
	out, _, e := TransferMaterial(base, d)
	if e == nil || !reflect.DeepEqual(out, base) {
		t.Fatal("bad donor accepted")
	}
}
func TestSurfaceMaskAndUndo(t *testing.T) {
	m, e := SeparateMaterial(donorFixture())
	if e != nil {
		t.Fatal(e)
	}
	copy := m.Clone()
	n := m.MaskSurface(Vec{1. / 3, 1. / 3, 0}, Vec{0, 0, -1}, .2, false)
	if n != 1 || m.Surface.Mask[0] || !copy.Surface.Mask[0] {
		t.Fatal(n)
	}
	v := ComposeSurface(m)
	if v.UV[0].Texture != -1 || v.UV[1].Texture < 0 {
		t.Fatal("mask applied incorrectly")
	}
	if m.MaskSurface(Vec{1. / 3, 1. / 3, 0}, Vec{0, 0, -1}, .2, true) != 1 {
		t.Fatal("restore failed")
	}
	if !reflect.DeepEqual(m, copy) {
		t.Fatal("restoration failed")
	}
}
func TestSurfaceProjectRoundtrip(t *testing.T) {
	m, e := SeparateMaterial(donorFixture())
	if e != nil {
		t.Fatal(e)
	}
	raw, e := json.Marshal(m)
	if e != nil {
		t.Fatal(e)
	}
	var r Mesh
	if e = json.Unmarshal(raw, &r); e != nil {
		t.Fatal(e)
	}
	if e = validateAI(r); e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(m, r) {
		t.Fatal("layer lost")
	}
	composed, _, e := ComposeLayers(r)
	if e != nil {
		t.Fatal(e)
	}
	if e = Export(composed, t.TempDir()+"/colored.glb"); e != nil {
		t.Fatal(e)
	}
}
func TestSurfaceTopologyGuard(t *testing.T) {
	m, e := SeparateMaterial(donorFixture())
	if e != nil {
		t.Fatal(e)
	}
	if m.Subdivide() == nil {
		t.Fatal("unexpected topology modification")
	}
	if _, e := RemoveRegion(m, Vec{1. / 3, 1. / 3, 0}, .2); e == nil {
		t.Fatal("cut with layer allowed")
	}
	m = ComposeSurface(m)
	if e = m.Subdivide(); e != nil {
		t.Fatal(e)
	}
}
func TestSurfaceTransferDifferentTopology(t *testing.T) {
	base := testAIShape()
	if e := base.Subdivide(); e != nil {
		t.Fatal(e)
	}
	out, n, e := TransferMaterial(base, donorFixture())
	if e != nil || n != len(base.F) || !reflect.DeepEqual(base.V, out.V) {
		t.Fatal(n, e)
	}
	for i, uv := range out.Surface.UV {
		if uv.Texture != i/4 {
			t.Fatal("wrong surface group", i, uv.Texture)
		}
	}
}
func TestClearOldColorsPreservesNewMaterial(t *testing.T) {
	m, _, e := TransferMaterial(testAIShape(), donorFixture())
	if e != nil {
		t.Fatal(e)
	}
	before := m.Clone()
	m.ClearOldColors()
	if !reflect.DeepEqual(m.Surface, before.Surface) || !reflect.DeepEqual(m.V, before.V) || len(m.Layers) > 0 || len(m.Textures) > 0 || m.F[0].Color != (RGB{185, 190, 203}) {
		t.Fatal("clearing base affected new layer")
	}
}
