package main

import (
	"reflect"
	"testing"
)

func Test14UVIsland(t *testing.T) {
	m := cube13(t, Vec{})
	m.Textures = [][]byte{{1}}
	m.UV = make([]FaceUV, len(m.F))
	for i, f := range m.F {
		m.UV[i] = bareUV()
		if i < 2 {
			m.UV[i].Texture = 0
			for j, k := range []int{f.A, f.B, f.C} {
				v := m.V[k]
				m.UV[i].Points[j] = UVPoint{v.X, v.Y}
			}
		}
	}
	ids, e := UVIsland(m, 0)
	if e != nil || len(ids) != 2 {
		t.Fatal(ids, e)
	}
	out, e := TransformUVIsland(m, 0, .1, .2, 1, 0)
	if e != nil || !reflect.DeepEqual(out.V, m.V) || out.UV[2] != m.UV[2] || out.UV[1] == m.UV[1] {
		t.Fatal(e)
	}
}
func Test14FeatureLoop(t *testing.T) {
	m := cube13(t, Vec{})
	l, e := FeatureLoop(m, edgeID(0, 3), 0)
	if e != nil || len(l) != 4 {
		t.Fatal(l, e)
	}
}
func Test14SectionCut(t *testing.T) {
	m := cube13(t, Vec{})
	out, l, e := SectionLoopCut(m, edgeID(0, 1), .5)
	if e != nil || len(l) != 8 || !closedMesh(out) || len(out.V) != 16 {
		t.Fatal(len(l), len(out.V), e)
	}
	if len(m.V) != 8 {
		t.Fatal("mutated")
	}
}
func Test14ShellColor(t *testing.T) {
	m := cube13(t, Vec{})
	b := cube13(t, Vec{4, 0, 0})
	m, e := PasteRegion(m, RegionCopy{V: b.V, F: b.F}, Vec{}, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	c := RGB{1, 2, 3}
	out, e := SetShellColor(m, 0, c)
	if e != nil || out.F[0].Color != c || out.F[12] != m.F[12] || !reflect.DeepEqual(out.V, m.V) {
		t.Fatal(e)
	}
}
func Test14DisjointBoolean(t *testing.T) {
	a, b := cube13(t, Vec{}), cube13(t, Vec{5, 0, 0})
	a.F[0].Color = RGB{1, 2, 3}
	out, e := DetailBoolean(a, b, "union", 40)
	if e != nil || len(out.V) != 16 || len(out.F) != 24 || out.F[0] != a.F[0] || !closedMesh(out) {
		t.Fatal(e)
	}
	out, e = DetailBoolean(a, b, "difference", 40)
	if e != nil || !reflect.DeepEqual(a, out) {
		t.Fatal(e)
	}
}
func Test14MultiBevel(t *testing.T) {
	m := cube13(t, Vec{})
	out, e := BevelEdges(m, []EdgeID{edgeID(0, 1), edgeID(6, 7)}, .12)
	if e != nil || !closedMesh(out) || len(out.F) <= len(m.F) {
		t.Fatal(e)
	}
	out, e = BevelEdges(m, []EdgeID{edgeID(0, 1), edgeID(0, 3)}, .12)
	if e == nil || !reflect.DeepEqual(m, out) {
		t.Fatal("unsafe adjacent bevel")
	}
}
func Test14Atlas(t *testing.T) {
	m := cube13(t, Vec{})
	out, e := UnwrapTriangleAtlas(m)
	if e != nil || !reflect.DeepEqual(m.V, out.V) || !reflect.DeepEqual(m.F, out.F) || len(out.UV) != 12 || out.UV[0] == out.UV[1] || len(out.Textures) != 1 {
		t.Fatal(e)
	}
	if _, e = UnwrapTriangleAtlas(out); e == nil {
		t.Fatal("overwrote texture")
	}
}
func Test14UVSeam(t *testing.T) {
	m := cube13(t, Vec{})
	m.Textures = [][]byte{{1}}
	m.UV = make([]FaceUV, len(m.F))
	for i, f := range m.F {
		m.UV[i] = bareUV()
		if i < 2 {
			m.UV[i].Texture = 0
			for j, k := range []int{f.A, f.B, f.C} {
				v := m.V[k]
				m.UV[i].Points[j] = UVPoint{v.X + float64(i)*.5, v.Y}
			}
		}
	}
	ids, e := UVIsland(m, 0)
	if e != nil || len(ids) != 1 {
		t.Fatal(ids, e)
	}
}
func Test14HighResolutionBoolean(t *testing.T) {
	a, b := cube13(t, Vec{}), cube13(t, Vec{1, 0, 0})
	out, e := DetailBoolean(a, b, "union", 96)
	if e != nil || !closedMesh(out) || len(out.F) < 10000 {
		t.Fatal(e, len(out.F))
	}
}
