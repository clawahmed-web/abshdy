package main

import (
	"math"
	"reflect"
	"testing"
)

func cube13(t *testing.T, p Vec) Mesh {
	t.Helper()
	c, e := Primitive("cube")
	if e != nil {
		t.Fatal(e)
	}
	m, e := PasteRegion(Mesh{}, c, p, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	return m
}
func TestPrecisionSplit(t *testing.T) {
	m := cube13(t, Vec{})
	before := m.Clone()
	m.UV = make([]FaceUV, len(m.F))
	for i := range m.UV {
		m.UV[i] = bareUV()
	}
	out, i, e := SplitEdge(m, edgeID(0, 1), .5)
	if e != nil || i != 8 || len(out.F) != 14 || !closedMesh(out) || len(out.UV) != 14 {
		t.Fatal(e, i, InspectMesh(out))
	}
	if !reflect.DeepEqual(before.V, m.V) || !reflect.DeepEqual(before.F, m.F) {
		t.Fatal("mutated input")
	}
}
func TestPrecisionKnife(t *testing.T) {
	m := cube13(t, Vec{})
	out, e := KnifeFace(m, edgeID(0, 3), edgeID(3, 2))
	if e != nil || !closedMesh(out) || !edgeExists(out, edgeID(8, 9)) {
		t.Fatal(e)
	}
	if _, e = KnifeFace(m, edgeID(0, 1), edgeID(6, 7)); e == nil {
		t.Fatal("invalid knife")
	}
}
func TestPrecisionBevel(t *testing.T) {
	m := cube13(t, Vec{})
	out, e := BevelConvexEdge(m, edgeID(0, 1), .2)
	if e != nil || !closedMesh(out) {
		t.Fatal(e)
	}
	if len(out.V) <= len(m.V) {
		t.Fatal("no chamfer")
	}
	if _, e = BevelConvexEdge(m, edgeID(0, 2), .2); e == nil {
		t.Fatal("coplanar accepted")
	}
}
func TestPrecisionBoolean(t *testing.T) {
	a, b := cube13(t, Vec{}), cube13(t, Vec{1, 0, 0})
	volume := func(m Mesh) float64 {
		v := 0.
		for _, f := range m.F {
			v += m.V[f.A].dot(m.V[f.B].cross(m.V[f.C])) / 6
		}
		return v
	}
	for op, want := range map[string]float64{"union": 12, "difference": 4, "intersection": 4} {
		m, e := VoxelBoolean(a, b, op, 32)
		if e != nil || !closedMesh(m) || math.Abs(volume(m)-want) > .9 {
			t.Fatal(op, e, volume(m))
		}
	}
	if _, e := VoxelBoolean(a, cube13(t, Vec{10, 0, 0}), "intersection", 32); e == nil {
		t.Fatal("empty result accepted")
	}
}
func TestPrecisionUV(t *testing.T) {
	m := cube13(t, Vec{})
	m.UV = make([]FaceUV, len(m.F))
	m.Textures = [][]byte{{1}}
	before := m.Clone()
	if e := MoveUVCorner(&m, 0, 1, .2, -.1); e != nil {
		t.Fatal(e)
	}
	if m.UV[0].Points[1] != (UVPoint{.2, -.1}) || !reflect.DeepEqual(m.V, before.V) || m.UV[1] != before.UV[1] {
		t.Fatal("wrong UV")
	}
}
func TestPrecisionGizmo(t *testing.T) {
	c := Camera{Yaw: 0, Pitch: 0, Zoom: 1}
	d, ok := GizmoDelta(c, 500, 500, 0, 18, 0)
	if !ok || math.Abs(d.X-.1) > 1e-9 || d.Y != 0 || d.Z != 0 {
		t.Fatal(d, ok)
	}
	if _, ok = GizmoDelta(c, 500, 500, 1, 18, 0); ok {
		t.Fatal("hidden axis")
	}
}
func TestPrecisionAxisScale(t *testing.T) {
	m := cube13(t, Vec{})
	other := cube13(t, Vec{5, 0, 0})
	out, e := PasteRegion(m, RegionCopy{V: other.V, F: other.F}, Vec{}, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	scaled, e := ScalePartAxis(out, 0, 0, 2)
	if e != nil {
		t.Fatal(e)
	}
	for i, v := range out.V {
		want := v
		if i < 8 {
			want.X *= 2
		}
		if scaled.V[i] != want {
			t.Fatal(i, scaled.V[i], want)
		}
	}
}
func TestPrecisionBevelRejectConcave(t *testing.T) {
	m := cube13(t, Vec{})
	m.V[6] = Vec{0, 0, 0}
	if _, e := BevelConvexEdge(m, edgeID(0, 1), .1); e == nil {
		t.Fatal("concave accepted")
	}
}
func TestPrecisionPick(t *testing.T) {
	m := cube13(t, Vec{})
	c := Camera{Yaw: 0, Pitch: 0, Zoom: 1}
	p := project(Vec{0, -1, -.97}, c, 500, 500)
	e, ok := PickEdge(m, c, 500, 500, p.X, p.Y)
	if !ok || e != edgeID(0, 1) {
		t.Fatal(e, ok)
	}
}
