package main

import (
	"encoding/json"
	"image/png"
	"math"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func Test15RigBindAndRest(t *testing.T) {
	m := cube13(t, Vec{})
	b, e := AutoStudioBones(m)
	if e != nil || len(b) != 3 {
		t.Fatal(e)
	}
	r, e := BindStudioRig(m, b)
	if e != nil {
		t.Fatal(e)
	}
	for _, w := range r.Weights {
		if w.Weight < 0 || w.Weight > 1 {
			t.Fatal(w)
		}
	}
	p, e := PoseStudio(m, r, 0)
	if e != nil || !reflect.DeepEqual(p.V, m.V) {
		t.Fatal(e, p.V, m.V)
	}
	if !reflect.DeepEqual(p.F, m.F) {
		t.Fatal("topology changed")
	}
}
func Test15KeyInterpolation(t *testing.T) {
	m := cube13(t, Vec{})
	b, _ := AutoStudioBones(m)
	r, _ := BindStudioRig(m, b)
	for _, k := range []StudioKey{{0, 10, Vec{0, 0, 90}}, {0, 0, Vec{}}, {0, 10, Vec{0, 0, 60}}} {
		if e := r.SetKey(k.Bone, k.Frame, k.Rotation); e != nil {
			t.Fatal(e)
		}
	}
	if r.Rotation(0, 5).Z != 30 || len(r.Keys) != 2 || r.Rotation(0, 40).Z != 60 {
		t.Fatal(r.Keys)
	}
	if !reflect.DeepEqual(StudioKeyFrames(r), []int{0, 10}) {
		t.Fatal(StudioKeyFrames(r))
	}
}
func Test15ParentRotation(t *testing.T) {
	r := StudioRig{Bones: []StudioBone{{"root", -1, Vec{}, Vec{0, 0, 1}}, {"child", 0, Vec{0, 0, 1}, Vec{0, 0, 2}}}}
	_ = r.SetKey(0, 0, Vec{90, 0, 0})
	a := studioTransforms(r, 0)
	v := a[1].point(Vec{0, 0, 2})
	if dist2(v, Vec{0, -2, 0}) > 1e-12 {
		t.Fatal(v)
	}
}
func Test15PosePreservesUV(t *testing.T) {
	m := cube13(t, Vec{})
	m, err := UnwrapTriangleAtlas(m)
	if err != nil {
		t.Fatal(err)
	}
	b, _ := AutoStudioBones(m)
	r, e := BindStudioRig(m, b)
	if e != nil {
		t.Fatal(e)
	}
	before := m.Clone()
	_ = r.SetKey(0, 0, Vec{0, 0, 45})
	p, e := PoseStudio(m, r, 0)
	if e != nil || reflect.DeepEqual(p.V, m.V) || !reflect.DeepEqual(p.UV, m.UV) || !reflect.DeepEqual(p.F, m.F) || !reflect.DeepEqual(m, before) {
		t.Fatal(e)
	}
}
func Test15RejectStaleRig(t *testing.T) {
	m := cube13(t, Vec{})
	b, _ := AutoStudioBones(m)
	r, _ := BindStudioRig(m, b)
	m.V[0].X += .1
	if _, e := PoseStudio(m, r, 0); e == nil {
		t.Fatal("stale rest accepted")
	}
	b[0].Parent = 1
	if _, e := BindStudioRig(m, b); e == nil {
		t.Fatal("cycle accepted")
	}
}
func Test15SceneVisibility(t *testing.T) {
	a, b := cube13(t, Vec{}), cube13(t, Vec{4, 0, 0})
	m, e := PasteRegion(a, RegionCopy{V: b.V, F: b.F}, Vec{}, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	m, e = UnwrapTriangleAtlas(m)
	if e != nil {
		t.Fatal(e)
	}
	s := NewStudioScene(m)
	if len(s.Objects) != 2 {
		t.Fatal(s.Objects)
	}
	s.Objects[0].Hidden = true
	s.Objects[1].Material.Metallic = .8
	out, mat, e := StudioRenderMesh(m, s)
	if e != nil || len(out.F) != 12 || len(out.UV) != 12 || !reflect.DeepEqual(out.UV, m.UV[12:]) || mat[0].Metallic != .8 || len(m.F) != 24 {
		t.Fatal(e, len(out.F))
	}
}
func Test15ScenePersistence(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	b, _ := AutoStudioBones(m)
	s.Rig, _ = BindStudioRig(m, b)
	s.Objects[0].Name = "Body"
	s.CameraSet = true
	s.Camera = Camera{Yaw: 35, Pitch: 20, Zoom: 1}
	s.Frame = 3
	s.Light.Kind = "area"
	_ = s.Rig.SetKey(1, 3, Vec{10, 0, 0})
	data, e := json.Marshal(s)
	if e != nil {
		t.Fatal(e)
	}
	var v StudioScene
	if e = json.Unmarshal(data, &v); e != nil || !reflect.DeepEqual(s, v) || v.Check(m) != nil || v.Rig.Check(m) != nil {
		t.Fatal(e)
	}
	m.F[0], m.F[1] = m.F[1], m.F[0]
	if v.Check(m) == nil {
		t.Fatal("stale mapping accepted")
	}
}
func Test15LightAndMaterials(t *testing.T) {
	n := Vec{0, 0, 1}
	l := StudioLight{"directional", n, 1, .2, .5}
	a, b := studioShade(Vec{}, n, n, l, StudioMaterial{.4, 0, .5})
	c, d := studioShade(Vec{}, n, n, l, StudioMaterial{.4, 1, .5})
	if !(a > c && d > b) {
		t.Fatal(a, b, c, d)
	}
	l.Kind = "point"
	l.Position = Vec{0, 0, 10}
	c, _ = studioShade(Vec{}, n, n, l, studioMaterial())
	if c >= a {
		t.Fatal("point attenuation absent")
	}
	l.Kind = "area"
	l.Size = 2
	if a, b := studioShade(Vec{}, n, n, l, studioMaterial()); !finite(a) || !finite(b) {
		t.Fatal(a, b)
	}
}
func Test15RenderAndShadow(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	c := Camera{Yaw: 25, Pitch: 35, Zoom: 1}
	out, mat, e := StudioRenderMesh(m, s)
	if e != nil {
		t.Fatal(e)
	}
	a := renderStudio(out, c, 200, 180, false, true, false, -1, &s.Light, mat, false)
	b := renderStudio(out, c, 200, 180, false, true, false, -1, &s.Light, mat, true)
	if reflect.DeepEqual(a, b) {
		t.Fatal("no ground shadow")
	}
	s.Light.Intensity = 0
	d := renderStudio(out, c, 200, 180, false, true, false, -1, &s.Light, mat, false)
	if reflect.DeepEqual(a, d) {
		t.Fatal("light didn't affect pixels")
	}
	p := filepath.Join(t.TempDir(), "scene.png")
	if e := StudioPNG(m, s, c, 200, 180, p); e != nil {
		t.Fatal(e)
	}
	f, e := os.Open(p)
	if e != nil {
		t.Fatal(e)
	}
	defer f.Close()
	im, e := png.Decode(f)
	if e != nil || im.Bounds().Dx() != 200 || im.Bounds().Dy() != 180 {
		t.Fatal(e)
	}
}
func Test15InvalidScene(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	s.Objects[0].Material.Roughness = math.NaN()
	if s.Check(m) == nil {
		t.Fatal("accepted NaN")
	}
	s = NewStudioScene(m)
	s.Light.Kind = "bad"
	if s.Check(m) == nil {
		t.Fatal("accepted unknown light")
	}
	r := StudioRig{}
	if _, e := PoseStudio(m, r, 0); e == nil {
		t.Fatal("unbound pose accepted")
	}
}
