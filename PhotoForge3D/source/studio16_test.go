package main

import (
	"encoding/json"
	"math"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func Test16PaintWeights(t *testing.T) {
	m := cube13(t, Vec{})
	b, _ := AutoStudioBones(m)
	r, e := BindStudioRig(m, b)
	if e != nil {
		t.Fatal(e)
	}
	before := append([]StudioWeight(nil), r.Weights...)
	out, n, e := PaintRigWeight(m, r, 2, m.V[0], .1, 1)
	if e != nil || n != 1 || out.Weights[0].A != 2 || out.Weights[0].Weight != 1 || !reflect.DeepEqual(before, r.Weights) || !reflect.DeepEqual(out.Weights[1:], r.Weights[1:]) {
		t.Fatal(n, e, out.Weights)
	}
	out, n, e = PaintRigWeight(m, out, 2, m.V[0], .1, -.5)
	if e != nil || n != 1 || out.Weights[0].Weight != .5 {
		t.Fatal(n, e)
	}
}
func Test16IK(t *testing.T) {
	m := cube13(t, Vec{})
	b := []StudioBone{{"root", -1, Vec{}, Vec{0, 0, 1}}, {"tip", 0, Vec{0, 0, 1}, Vec{0, 0, 2}}}
	r, e := BindStudioRig(m, b)
	if e != nil {
		t.Fatal(e)
	}
	target := Vec{1, 0, 1}
	out, d, e := SolveRigIK(m, r, 1, 10, target)
	if e != nil || d > .12 || len(r.Keys) != 0 || len(out.Keys) != 2 {
		t.Fatal(d, e, out.Keys)
	}
	p := studioTransforms(out, 10)[1].point(b[1].Tail)
	if math.Abs(math.Sqrt(dist2(p, target))-d) > 1e-8 {
		t.Fatal(p, d)
	}
}
func Test16MoveKey(t *testing.T) {
	r := StudioRig{Bones: []StudioBone{{"b", -1, Vec{}, Vec{0, 0, 1}}}, Keys: []StudioKey{{0, 1, Vec{1, 0, 0}}, {0, 3, Vec{3, 0, 0}}}}
	out, e := MoveRigKey(r, 0, 1, 2)
	if e != nil || out.Keys[0].Frame != 2 || r.Keys[0].Frame != 1 {
		t.Fatal(e)
	}
	if _, e := MoveRigKey(r, 0, 1, 3); e == nil {
		t.Fatal("collision")
	}
}
func Test16MaterialLayer(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	s.MaterialLayers = []MaterialLayer{{"finish", 0, true, .5, StudioMaterial{1, 1, 1}}}
	v := LayeredMaterial(s, 0)
	if v.Metallic != .5 || math.Abs(v.Roughness-.775) > 1e-8 {
		t.Fatal(v)
	}
	out, mat, e := StudioRenderMesh(m, s)
	if e != nil || mat[0] != v || !reflect.DeepEqual(out.F, m.F) {
		t.Fatal(e)
	}
	s.MaterialLayers[0].Enabled = false
	if LayeredMaterial(s, 0) != s.Objects[0].Material {
		t.Fatal("hide failed")
	}
	s.MaterialLayers[0].Opacity = 2
	if s.Check(m) == nil {
		t.Fatal("invalid layer accepted")
	}
}
func Test16MultiLight(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	n := Vec{0, 0, 1}
	s.Light.Position = n
	a, b := MultiLightShade(Vec{}, n, n, s.Light, nil, studioMaterial())
	s.ExtraLights = []StudioLight{{"directional", n, .4, .8, .5}}
	c, d := MultiLightShade(Vec{}, n, n, s.Light, s.ExtraLights, studioMaterial())
	if c <= a || d <= b || c-a > .401 {
		t.Fatal(a, b, c, d)
	}
	data, _ := json.Marshal(s)
	var s2 StudioScene
	if e := json.Unmarshal(data, &s2); e != nil || !reflect.DeepEqual(s, s2) || s2.Check(m) != nil {
		t.Fatal(e)
	}
}
func Test16Sequence(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	s.End = 2
	dir, e := ExportFrameSequence(m, s, Camera{Yaw: 25, Pitch: 20, Zoom: 1}, t.TempDir(), 0, 2, 1, 64, 64, nil)
	if e != nil {
		t.Fatal(e)
	}
	for _, n := range []string{"frame_00000.png", "frame_00001.png", "frame_00002.png", "sequence.txt"} {
		if _, e = os.Stat(filepath.Join(dir, n)); e != nil {
			t.Fatal(e)
		}
	}
	if _, e = ExportFrameSequence(m, s, Camera{}, t.TempDir(), 0, 3, 1, 64, 64, nil); e == nil {
		t.Fatal("invalid sequence")
	}
}
func Test16ExactPaintReorder(t *testing.T) {
	base := testAIShape()
	donor := donorFixture()
	donor.F[0], donor.F[1] = donor.F[1], donor.F[0]
	donor.UV[0], donor.UV[1] = donor.UV[1], donor.UV[0]
	f := &donor.F[1]
	f.A, f.B, f.C = f.B, f.C, f.A
	q := &donor.UV[1]
	q.Points[0], q.Points[1], q.Points[2] = q.Points[1], q.Points[2], q.Points[0]
	out, e := AttachPaintedMesh(base, donor)
	if e != nil || !reflect.DeepEqual(out.V, base.V) || !reflect.DeepEqual(out.F, base.F) || !reflect.DeepEqual(out.Surface.UV, donorFixture().UV) || base.Surface != nil {
		t.Fatal(e)
	}
}
func Test16PaintRejectGeometry(t *testing.T) {
	m := testAIShape()
	d := donorFixture()
	d.V[0].X += .01
	out, e := AttachPaintedMesh(m, d)
	if e == nil || !reflect.DeepEqual(out, m) {
		t.Fatal("changed geometry accepted")
	}
	d = donorFixture()
	d.F[1] = d.F[0]
	if _, e = AttachPaintedMesh(m, d); e == nil {
		t.Fatal("ambiguous triangle accepted")
	}
}
func Test16TextureCache(t *testing.T) {
	b := donorFixture().Textures[0]
	a := cachedTexture(b)
	if a == nil || a != cachedTexture(append([]byte(nil), b...)) || cachedTexture([]byte("bad")) != nil {
		t.Fatal("cache failure")
	}
}
func Test16MultiLightPixels(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	c := Camera{Yaw: 25, Pitch: 30, Zoom: 1}
	out, mat, e := StudioRenderMesh(m, s)
	if e != nil {
		t.Fatal(e)
	}
	a := renderStudio(out, c, 100, 100, false, true, false, -1, &s.Light, mat, false)
	b := renderStudio(out, c, 100, 100, false, true, false, -1, &s.Light, mat, false, StudioLight{"directional", Vec{1, -2, 3}, .8, 0, .5})
	if reflect.DeepEqual(a, b) {
		t.Fatal("fill light did not affect rendering")
	}
}
