package main

import (
	"math"
	"reflect"
	"testing"
)

func primitiveMesh(t *testing.T, kind string) Mesh {
	t.Helper()
	p, e := Primitive(kind)
	if e != nil {
		t.Fatal(e)
	}
	m, e := PasteRegion(Mesh{}, p, Vec{}, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	return m
}
func TestModelPrimitivesClosed(t *testing.T) {
	for _, kind := range []string{"cube", "sphere", "cylinder", "torus", "keyring"} {
		t.Run(kind, func(t *testing.T) {
			m := primitiveMesh(t, kind)
			if h := InspectMesh(m); h != (MeshHealth{}) {
				t.Fatal(h)
			}
			vol := 0.
			for _, f := range m.F {
				vol += m.V[f.A].dot(m.V[f.B].cross(m.V[f.C])) / 6
			}
			if vol <= 0 {
				t.Fatal("bad outward winding", vol)
			}
		})
	}
}
func TestModelKeychainRingIsVerticalAndHollow(t *testing.T) {
	m := primitiveMesh(t, "keyring")
	minX, maxX := math.Inf(1), math.Inf(-1)
	minY, maxY := math.Inf(1), math.Inf(-1)
	minZ, maxZ := math.Inf(1), math.Inf(-1)
	minRadial := math.Inf(1)
	for _, v := range m.V {
		minX, maxX = math.Min(minX, v.X), math.Max(maxX, v.X)
		minY, maxY = math.Min(minY, v.Y), math.Max(maxY, v.Y)
		minZ, maxZ = math.Min(minZ, v.Z), math.Max(maxZ, v.Z)
		minRadial = math.Min(minRadial, math.Hypot(v.X, v.Z))
	}
	if maxX-minX < 1.8 || maxZ-minZ < 1.8 {
		t.Fatal("keychain ring is not a full upright loop", maxX-minX, maxZ-minZ)
	}
	if maxY-minY > .25 || maxY-minY < .22 {
		t.Fatal("keychain ring thickness is unexpected", maxY-minY)
	}
	if minRadial < .69 {
		t.Fatal("keychain ring hole is not open", minRadial)
	}
	if h := InspectMesh(m); h != (MeshHealth{}) {
		t.Fatal("keychain ring is not watertight", h)
	}
}

func TestModelFaceStepClosed(t *testing.T) {
	for _, q := range [][2]float64{{0, .2}, {.3, 0}, {.3, .2}, {0, -.1}} {
		m := testAIShape()
		before := m.Clone()
		out, e := FaceStep(m, 0, q[0], q[1])
		if e != nil {
			t.Fatal(e)
		}
		if !reflect.DeepEqual(m, before) || len(out.V) != 7 || len(out.F) != 10 || InspectMesh(out) != (MeshHealth{}) {
			t.Fatal("face operation changed base or topology", InspectMesh(out))
		}
		if !reflect.DeepEqual(out.F[1:4], m.F[1:]) {
			t.Fatal("other faces changed")
		}
	}
}
func TestModelFaceStepUV(t *testing.T) {
	m, _, e := ProjectColors(testAIShape(), []Ref{colorRef(angles[0], RGB{2, 3, 4})})
	if e != nil {
		t.Fatal(e)
	}
	o, e := FaceStep(m, 0, .2, .05)
	if e != nil {
		t.Fatal(e)
	}
	if len(o.UV) != len(o.F) || !reflect.DeepEqual(m.UV[1:], o.UV[1:4]) || o.UV[4].Texture != -1 {
		t.Fatal("UV corrupted")
	}
}
func TestModelCloneGeometry(t *testing.T) {
	m := primitiveMesh(t, "cube")
	orig := m.Clone()
	c, e := CopyRegion(m, Vec{}, 3)
	if e != nil {
		t.Fatal(e)
	}
	out, e := PasteRegion(m, c, Vec{3, 0, 0}, .5, 90)
	if e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(m, orig) || !reflect.DeepEqual(m.V, out.V[:len(m.V)]) || len(out.F) != 2*len(m.F) || InspectMesh(out) != (MeshHealth{}) {
		t.Fatal("clone error")
	}
	v := out.V[len(m.V)]
	if math.Abs(v.X-3.5) > 1e-8 || math.Abs(v.Y+.5) > 1e-8 {
		t.Fatal(v)
	}
}
func TestModelCloneUV(t *testing.T) {
	m, _, e := ProjectColors(testAIShape(), []Ref{colorRef(angles[0], RGB{2, 3, 4})})
	if e != nil {
		t.Fatal(e)
	}
	c, e := CopyRegion(m, Vec{}, 2)
	if e != nil {
		t.Fatal(e)
	}
	o, e := PasteRegion(m, c, Vec{4, 0, 0}, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	if len(o.Textures) != 2 || o.UV[4].Texture != 1 || o.UV[0].Texture != 0 {
		t.Fatal("texture reference lost")
	}
}
func TestModelFillHole(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.F = m.F[:len(m.F)-2]
	if InspectMesh(m).Boundary != 4 {
		t.Fatal("setup")
	}
	out, e := FillHole(m)
	if e != nil {
		t.Fatal(e)
	}
	if InspectMesh(out) != (MeshHealth{}) {
		t.Fatal(InspectMesh(out))
	}
	if _, e = FillHole(out); e == nil {
		t.Fatal("accepted closed mesh")
	}
}
func TestModelWeld(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.V = append(m.V, m.V[m.F[0].A])
	m.F[0].A = len(m.V) - 1
	out, n, e := WeldNear(m, .001)
	if e != nil || n != 1 || InspectMesh(out) != (MeshHealth{}) {
		t.Fatal(e, n, InspectMesh(out))
	}
}
func TestModelWeldRejectCollapse(t *testing.T) {
	m := testAIShape()
	m.V[1] = Vec{.0001, 0, 0}
	out, n, e := WeldNear(m, .001)
	if e == nil || n != 0 || !reflect.DeepEqual(m, out) {
		t.Fatal("collapse accepted")
	}
}
func TestModelFacePick(t *testing.T) {
	m := testAIShape()
	c := Camera{Yaw: 0, Pitch: -90, Zoom: 1}
	p := project(Vec{.25, .25, 0}, c, 600, 600)
	id, v, ok := PickFace(m, c, 600, 600, p.X, p.Y)
	if !ok || id != 0 || dist2(v, Vec{.25, .25, 0}) > 1e-16 {
		t.Fatal(id, v, ok)
	}
}
func TestModelUVGeometryLocked(t *testing.T) {
	m, _, e := ProjectColors(testAIShape(), []Ref{colorRef(angles[0], RGB{1, 2, 3})})
	if e != nil {
		t.Fatal(e)
	}
	before := m.Clone()
	if e = FaceUVEdit(&m, 0, .1, .2, 1, 0); e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(m.V, before.V) || !reflect.DeepEqual(m.F, before.F) || !reflect.DeepEqual(m.UV[1:], before.UV[1:]) || math.Abs(m.UV[0].Points[0].U-before.UV[0].Points[0].U-.1) > 1e-9 {
		t.Fatal("UV operation affected other data")
	}
}
func TestModelCapRelax(t *testing.T) {
	m := testAIShape()
	out, e := RemoveRegion(m, Vec{1. / 3, 1. / 3, 0}, .15)
	if e != nil {
		t.Fatal(e)
	}
	before := out.Clone()
	if !RelaxCap(&out, .12) || out.V[3] != before.V[3] || InspectMesh(out) != (MeshHealth{}) {
		t.Fatal("seam relaxation affected outside vertex or topology")
	}
}
func TestModelRejectLayerTopology(t *testing.T) {
	m, e := SeparateMaterial(donorFixture())
	if e != nil {
		t.Fatal(e)
	}
	before := m.Clone()
	out, e := FaceStep(m, 0, 0, .2)
	if e == nil || !reflect.DeepEqual(out, before) {
		t.Fatal("layer damaged")
	}
	if e = FaceUVEdit(&m, 0, .1, 0, 1, 0); e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(m.V, before.V) || reflect.DeepEqual(m.Surface.UV, before.Surface.UV) {
		t.Fatal("overlay UV edit failed")
	}
}

func TestModelPartTransform(t *testing.T) {
	m := primitiveMesh(t, "cube")
	c, _ := Primitive("torus")
	m, e := PasteRegion(m, c, Vec{3, 0, 0}, .4, 0)
	if e != nil {
		t.Fatal(e)
	}
	before := m.Clone()
	ids, e := ConnectedPart(m, 12)
	if e != nil || len(ids) != len(c.V) {
		t.Fatal(e, len(ids))
	}
	out, e := TransformPart(m, 12, Vec{0, 1, 0}, 1.5, 45, 0)
	if e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(out.V[:8], m.V[:8]) || !reflect.DeepEqual(out.F, m.F) || reflect.DeepEqual(out.V[8:], m.V[8:]) || !reflect.DeepEqual(m, before) {
		t.Fatal("part transform changed base or failed")
	}
	if InspectMesh(out) != (MeshHealth{}) {
		t.Fatal("part topology")
	}
}
