package main

import (
	"encoding/json"
	"reflect"
	"testing"
)

func layerCube() Mesh {
	m := Mesh{V: []Vec{{-1, -1, -1}, {1, -1, -1}, {1, -1, 1}, {-1, -1, 1}, {-1, 1, -1}, {1, 1, -1}, {1, 1, 1}, {-1, 1, 1}}}
	for _, p := range [][3]int{{0, 1, 2}, {0, 2, 3}, {4, 7, 6}, {4, 6, 5}, {0, 4, 5}, {0, 5, 1}, {3, 2, 6}, {3, 6, 7}, {0, 3, 7}, {0, 7, 4}, {1, 5, 6}, {1, 6, 2}} {
		m.F = append(m.F, Triangle{p[0], p[1], p[2], RGB{185, 190, 203}})
	}
	return m
}
func newTestLayer(t *testing.T, a Angle, c RGB) PhotoLayer {
	t.Helper()
	l, e := NewPhotoLayer(colorRef(a, c))
	if e != nil {
		t.Fatal(e)
	}
	return l
}
func TestLayerFrontDoesNotProjectBack(t *testing.T) {
	m := layerCube()
	m.Layers = []PhotoLayer{newTestLayer(t, angles[0], RGB{240, 20, 10})}
	before := m.Clone()
	o, s, e := ComposeLayers(m)
	if e != nil {
		t.Fatal(e)
	}
	if s.Observed != 2 || s.Estimated != 0 || o.UV[0].Texture != 0 || o.UV[2].Texture != -1 || o.F[2].Color != m.F[2].Color {
		t.Fatal(s, o.UV)
	}
	if !reflect.DeepEqual(m, before) || !reflect.DeepEqual(m.V, o.V) {
		t.Fatal("base mesh mutated")
	}
}
func TestLayerHiddenEstimateUsesSurfaceColorsNotUV(t *testing.T) {
	m := layerCube()
	m.Layers = []PhotoLayer{newTestLayer(t, angles[0], RGB{230, 20, 10})}
	m.EstimateMissing = true
	o, s, e := ComposeLayers(m)
	if e != nil {
		t.Fatal(e)
	}
	if s.Estimated != 10 || o.UV[2].Texture != -1 || o.F[2].Color != (RGB{230, 20, 10}) {
		t.Fatal(s, o.F[2])
	}
}
func TestLayerOcclusion(t *testing.T) {
	m := Mesh{V: []Vec{{-1, -1, -1}, {1, -1, -1}, {0, -1, 1}, {-1, 1, -1}, {1, 1, -1}, {0, 1, 1}}, F: []Triangle{{0, 1, 2, RGB{}}, {3, 4, 5, RGB{}}}}
	m.Layers = []PhotoLayer{newTestLayer(t, angles[0], RGB{250, 20, 30})}
	o, s, e := ComposeLayers(m)
	if e != nil || s.Observed != 1 || o.UV[1].Texture != -1 {
		t.Fatal(s, e)
	}
}
func TestLayerHideMoveEraseRestore(t *testing.T) {
	m := layerCube()
	m.Layers = []PhotoLayer{newTestLayer(t, angles[0], RGB{230, 20, 10})}
	m.Layers[0].Visible = false
	_, s, e := ComposeLayers(m)
	if e != nil || s.Observed != 0 {
		t.Fatal(s, e)
	}
	m.Layers[0].Visible = true
	m.Layers[0].U = 2
	_, s, e = ComposeLayers(m)
	if e != nil || s.Observed != 0 {
		t.Fatal(s, e)
	}
	m.Layers[0].U = 0
	before := m.Clone()
	if !m.Layers[0].eraseAt(m, Vec{0, -1, 0}, 1, false) {
		t.Fatal("nothing erased")
	}
	m.EstimateMissing = true
	_, s, e = ComposeLayers(m)
	if e != nil || s.Observed != 0 || s.Estimated != 0 {
		t.Fatal(s, e)
	}
	if len(before.Layers[0].Erased) != 0 {
		t.Fatal("undo mutated")
	}
	if !m.Layers[0].eraseAt(m, Vec{0, -1, 0}, 1, true) {
		t.Fatal("nothing restored")
	}
	_, s, e = ComposeLayers(m)
	if e != nil || s.Observed != 2 {
		t.Fatal(s, e)
	}
}
func TestLayerMultipleAnglesAndStack(t *testing.T) {
	m := layerCube()
	m.Layers = []PhotoLayer{newTestLayer(t, angles[0], RGB{230, 20, 10}), newTestLayer(t, angles[2], RGB{10, 210, 20}), newTestLayer(t, angles[0], RGB{10, 20, 210})}
	o, s, e := ComposeLayers(m)
	if e != nil || s.Observed != 4 || o.F[0].Color.B != 210 || o.F[2].Color.G != 210 {
		t.Fatal(s, e)
	}
	m.Layers[2].Visible = false
	o, _, e = ComposeLayers(m)
	if e != nil || o.F[0].Color.R != 230 {
		t.Fatal(e)
	}
}
func TestLayerPersistenceAndExport(t *testing.T) {
	m := layerCube()
	m.Layers = []PhotoLayer{newTestLayer(t, angles[0], RGB{230, 20, 10})}
	m.Layers[0].Rotation = 15
	m.Layers[0].Scale = 1.1
	m.EstimateMissing = true
	b, e := json.Marshal(m)
	if e != nil {
		t.Fatal(e)
	}
	var a Mesh
	if e = json.Unmarshal(b, &a); e != nil || !reflect.DeepEqual(m, a) {
		t.Fatal(e)
	}
	if e = a.Subdivide(); e != nil || !reflect.DeepEqual(a.Layers, m.Layers) {
		t.Fatal(e)
	}
	o, _, e := ComposeLayers(a)
	if e != nil || len(o.Layers) != 0 || len(a.Layers) != 1 {
		t.Fatal(e)
	}
	if e = Export(o, t.TempDir()+"/layer.glb"); e != nil {
		t.Fatal(e)
	}
}
func TestLayerEraseBehindDoesNotChangeFront(t *testing.T) {
	m := layerCube()
	l := newTestLayer(t, angles[0], RGB{220, 30, 20})
	if l.eraseAt(m, Vec{0, 1, 0}, .5, false) || len(l.Erased) > 0 {
		t.Fatal("back erased front layer")
	}
}
func TestLayerIntentionalGapStaysUncolored(t *testing.T) {
	m := layerCube()
	m.Layers = []PhotoLayer{newTestLayer(t, angles[0], RGB{230, 20, 10})}
	m.EstimateMissing = true
	m.Layers[0].U = .5
	o, s, e := ComposeLayers(m)
	if e != nil || s.Observed != 1 || o.F[1].Color != m.F[1].Color || o.UV[1].Texture != -1 {
		t.Fatal(s, e, o.F[1])
	}
}
