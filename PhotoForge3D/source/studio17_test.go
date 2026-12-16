package main

import (
	"encoding/binary"
	"encoding/json"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"testing"
)

func Test17Recovery(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	p := Project{m, nil, Camera{Zoom: 1}, 48, s}
	dir := t.TempDir()
	h, e := SaveRecovery17(dir, p, [32]byte{})
	if e != nil {
		t.Fatal(e)
	}
	p.Studio.Objects[0].Name = "new"
	h, e = SaveRecovery17(dir, p, h)
	if e != nil {
		t.Fatal(e)
	}
	q, e := LoadRecovery17(dir)
	if e != nil || !reflect.DeepEqual(p, q) {
		t.Fatal(e)
	}
	if e = os.WriteFile(filepath.Join(dir, "latest.pf3d"), []byte("broken"), 0600); e != nil {
		t.Fatal(e)
	}
	q, e = LoadRecovery17(dir)
	if e != nil || q.Studio.Objects[0].Name == "new" {
		t.Fatal(e)
	}
}
func Test17RecoveryInvalid(t *testing.T) {
	m := cube13(t, Vec{})
	p := Project{m, nil, Camera{Zoom: 1}, 48, NewStudioScene(m)}
	dir := t.TempDir()
	h, e := SaveRecovery17(dir, p, [32]byte{})
	if e != nil {
		t.Fatal(e)
	}
	p.Camera.Zoom = math.NaN()
	if _, e = SaveRecovery17(dir, p, h); e == nil {
		t.Fatal("invalid recovery accepted")
	}
	if _, e = LoadRecovery17(dir); e != nil {
		t.Fatal(e)
	}
}
func Test17Region(t *testing.T) {
	m := cube13(t, Vec{})
	m, e := UnwrapTriangleAtlas(m)
	if e != nil {
		t.Fatal(e)
	}
	s := NewStudioScene(m)
	f := m.F[0]
	p := m.V[f.A].add(m.V[f.B]).add(m.V[f.C]).mul(1. / 3)
	r := Region17{"Hair", RGB{10, 20, 30}, true, make([]bool, len(m.F))}
	r, e = RegionBrush17(m, r, 0, p, .01, true)
	if e != nil || !r.Mask[0] || r.Mask[1] {
		t.Fatal(e)
	}
	s.Regions = []Region17{r}
	out, _, e := StudioRenderMesh(m, s)
	if e != nil || out.F[0].Color != r.Color || out.UV[0].Texture != -1 || out.UV[1] != m.UV[1] || !reflect.DeepEqual(out.V, m.V) {
		t.Fatal(e)
	}
	s.Regions[0].Enabled = false
	out, _, e = StudioRenderMesh(m, s)
	if e != nil || !reflect.DeepEqual(out.UV, m.UV) {
		t.Fatal(e)
	}
	s.Regions[0].Mask = nil
	if s.Check(m) == nil {
		t.Fatal("stale region")
	}
}
func Test17JointLimits(t *testing.T) {
	m := cube13(t, Vec{})
	b, _ := AutoStudioBones(m)
	r, e := BindStudioRig(m, b)
	if e != nil {
		t.Fatal(e)
	}
	r.Limits = []JointLimit17{{0, Vec{-30, -45, -60}, Vec{30, 45, 60}}}
	if e = r.SetKey(0, 0, Vec{90, -90, 100}); e != nil {
		t.Fatal(e)
	}
	if r.Rotation(0, 0) != (Vec{30, -45, 60}) || r.Check(m) != nil {
		t.Fatal(r.Rotation(0, 0))
	}
	r.Limits[0].Min.X = 31
	if r.Check(m) == nil {
		t.Fatal("invalid limits")
	}
}
func Test17Quat(t *testing.T) {
	r := Vec{35, 20, -70}
	q := studioQuat17(r)
	v := Vec{.3, .7, .1}
	g := Vec{v.X, v.Z, -v.Y}
	u := Vec{q[0], q[1], q[2]}
	a := g.add(u.cross(u.cross(g).add(g.mul(q[3]))).mul(2))
	p := studioRotate(v, r)
	if dist2(a, Vec{p.X, p.Z, -p.Y}) > 1e-12 {
		t.Fatal(a, p)
	}
}
func Test17RigGLB(t *testing.T) {
	m := cube13(t, Vec{})
	m, e := UnwrapTriangleAtlas(m)
	if e != nil {
		t.Fatal(e)
	}
	s := NewStudioScene(m)
	b, _ := AutoStudioBones(m)
	s.Rig, e = BindStudioRig(m, b)
	if e != nil {
		t.Fatal(e)
	}
	s.End = 3
	_ = s.Rig.SetKey(0, 0, Vec{})
	_ = s.Rig.SetKey(0, 3, Vec{0, 45, 0})
	p := filepath.Join(t.TempDir(), "rig.glb")
	if e = ExportRigGLB17(m, s, p); e != nil {
		t.Fatal(e)
	}
	raw, e := os.ReadFile(p)
	if e != nil {
		t.Fatal(e)
	}
	n := int(binary.LittleEndian.Uint32(raw[12:16]))
	var doc map[string]any
	if e = json.Unmarshal(raw[20:20+n], &doc); e != nil {
		t.Fatal(e)
	}
	if len(doc["skins"].([]any)) != 1 || len(doc["animations"].([]any)) != 1 || len(doc["nodes"].([]any)) != 4 || len(doc["images"].([]any)) == 0 {
		t.Fatal("missing GLB feature")
	}
	attrs := doc["meshes"].([]any)[0].(map[string]any)["primitives"].([]any)[0].(map[string]any)["attributes"].(map[string]any)
	for _, k := range []string{"JOINTS_0", "WEIGHTS_0", "TEXCOORD_0"} {
		if _, ok := attrs[k]; !ok {
			t.Fatal(k)
		}
	}
	if int(binary.LittleEndian.Uint32(raw[8:12])) != len(raw) {
		t.Fatal("size")
	}
}
func Test17MP4(t *testing.T) {
	ff, e := exec.LookPath("ffmpeg")
	if e != nil {
		t.Skip("optional ffmpeg unavailable")
	}
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	s.End = 2
	p := filepath.Join(t.TempDir(), "a.mp4")
	if e = ExportMP417(m, s, Camera{Yaw: 30, Pitch: 20, Zoom: 1}, ff, p); e != nil {
		t.Fatal(e)
	}
	b, e := os.ReadFile(p)
	if e != nil || len(b) < 100 || string(b[4:8]) != "ftyp" {
		t.Fatal(e)
	}
	if ExportMP417(m, s, Camera{Zoom: 1}, ff, p) == nil {
		t.Fatal("overwrote video")
	}
}

func Test17PBRMaps(t *testing.T) {
	m := cube13(t, Vec{})
	m, e := UnwrapTriangleAtlas(m)
	if e != nil {
		t.Fatal(e)
	}
	s := NewStudioScene(m)
	s, e = PutMap17(s, m.Textures[0], true, m.Textures[0])
	if e != nil {
		t.Fatal(e)
	}
	s, e = PutMap17(s, m.Textures[0], false, m.Textures[0])
	if e != nil || len(s.PBRMaps) != 1 {
		t.Fatal(e)
	}
	b, _ := AutoStudioBones(m)
	s.Rig, e = BindStudioRig(m, b)
	if e != nil {
		t.Fatal(e)
	}
	s.End = 2
	_ = s.Rig.SetKey(0, 0, Vec{})
	p := filepath.Join(t.TempDir(), "maps.glb")
	if e = ExportRigGLB17(m, s, p); e != nil {
		t.Fatal(e)
	}
	raw, _ := os.ReadFile(p)
	n := int(binary.LittleEndian.Uint32(raw[12:16]))
	var doc map[string]any
	if e = json.Unmarshal(raw[20:20+n], &doc); e != nil {
		t.Fatal(e)
	}
	mat := doc["materials"].([]any)[0].(map[string]any)
	if mat["normalTexture"] == nil || mat["pbrMetallicRoughness"].(map[string]any)["metallicRoughnessTexture"] == nil || len(doc["images"].([]any)) != 3 {
		t.Fatal(mat)
	}
	if _, e = PutMap17(s, m.Textures[0], true, []byte("bad")); e == nil {
		t.Fatal("accepted malformed image")
	}
}
func Test17SelfShadow(t *testing.T) {
	a, b := cube13(t, Vec{}), cube13(t, Vec{0, 0, 3})
	m, e := PasteRegion(a, RegionCopy{V: b.V, F: b.F}, Vec{}, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	sh := VertexShadow17(m, StudioLight{"directional", Vec{0, 0, 1}, 1, .2, .5})
	if len(sh) != len(m.V) {
		t.Fatal(len(sh))
	}
	for _, v := range sh {
		if v < .25 || v > 1 {
			t.Fatal(v)
		}
	}
	hit := false
	for i, v := range m.V {
		if v.Z < 1.1 && sh[i] < .95 {
			hit = true
		}
	}
	if !hit {
		t.Fatal("no occlusion detected", sh)
	}
	if VertexShadow17(m, StudioLight{"point", Vec{0, 0, 1}, 1, .2, .5}) != nil {
		t.Fatal("unsupported light should skip")
	}
}
func Test17UntexturedRig(t *testing.T) {
	m := cube13(t, Vec{})
	s := NewStudioScene(m)
	b, _ := AutoStudioBones(m)
	s.Rig, _ = BindStudioRig(m, b)
	s.End = 1
	_ = s.Rig.SetKey(0, 0, Vec{})
	if e := ExportRigGLB17(m, s, filepath.Join(t.TempDir(), "plain.glb")); e != nil {
		t.Fatal(e)
	}
}
func Benchmark17LargeViewport(b *testing.B) {
	c0, e := Primitive("cube")
	if e != nil {
		b.Fatal(e)
	}
	m, e := PasteRegion(Mesh{}, c0, Vec{}, 1, 0)
	if e != nil {
		b.Fatal(e)
	}
	for i := 0; i < 6; i++ {
		e = m.Subdivide()
		if e != nil {
			b.Fatal(e)
		}
	}
	c := Camera{Yaw: 25, Pitch: 20, Zoom: 1}
	l := StudioLight{"directional", Vec{-3, -4, 6}, 1, .35, .5}
	b.ResetTimer()
	b.ReportMetric(float64(len(m.F)), "faces")
	for i := 0; i < b.N; i++ {
		renderStudio(m, c, 640, 480, false, true, false, -1, &l, nil, true)
	}
}
