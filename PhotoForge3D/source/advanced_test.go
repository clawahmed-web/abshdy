package main

import (
	"encoding/json"
	"reflect"
	"testing"
)

func TestAdvancedShellDeleteDuplicate(t *testing.T) {
	m := primitiveMesh(t, "cube")
	c, e := ShellCopy(m, 0)
	if e != nil {
		t.Fatal(e)
	}
	out, e := PasteRegion(m, c, Vec{4, 0, 0}, 1, 0)
	if e != nil {
		t.Fatal(e)
	}
	if len(Shells(out)) != 2 {
		t.Fatal("shell count")
	}
	d, e := DeleteShell(out, len(m.F))
	if e != nil || !reflect.DeepEqual(d.F, m.F) || len(d.V) != len(m.V) {
		t.Fatal(e, d)
	}
	if _, e = DeleteShell(m, 0); e == nil {
		t.Fatal("last shell deleted")
	}
}
func TestAdvancedExtrudePlane(t *testing.T) {
	m := primitiveMesh(t, "cube")
	before := m.Clone()
	out, e := ExtrudePlane(m, 2, .5)
	if e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(m, before) || len(out.F) != 20 || len(out.V) != 12 || InspectMesh(out) != (MeshHealth{}) {
		t.Fatal(len(out.F), len(out.V), InspectMesh(out))
	}
	for _, f := range out.F[2:4] {
		for _, v := range []int{f.A, f.B, f.C} {
			if out.V[v].Z != 1.5 {
				t.Fatal("cap wrong")
			}
		}
	}
}
func TestAdvancedExtrudeRejectOpen(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.F = m.F[1:]
	out, e := ExtrudePlane(m, 0, .5)
	if e == nil || !reflect.DeepEqual(m, out) {
		t.Fatal("open accepted")
	}
}
func TestAdvancedModifiersPersist(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.Modifiers = []Modifier{{"smooth", true, .25}, {"subdivide", true, 1}, {"weld", false, .001}}
	before := m.Clone()
	b, _ := json.Marshal(m)
	var read Mesh
	if e := json.Unmarshal(b, &read); e != nil || !reflect.DeepEqual(m, read) {
		t.Fatal(e)
	}
	out, e := EvaluateModifiers(m)
	if e != nil || len(out.F) != 48 || len(out.Modifiers) != 0 || !reflect.DeepEqual(m, before) {
		t.Fatal(e)
	}
	if out.V[0] == m.V[0] {
		t.Fatal("smooth absent")
	}
}
func TestAdvancedModifierReject(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.Modifiers = []Modifier{{"unknown", true, 0}}
	out, e := EvaluateModifiers(m)
	if e == nil || !reflect.DeepEqual(m, out) {
		t.Fatal("invalid stack accepted")
	}
}
func TestAdvancedSmoothBoundary(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.F = m.F[2:]
	old := m.Clone()
	SmoothBoundary(&m, .5)
	for _, i := range []int{0, 1, 2, 3} {
		if m.V[i] != old.V[i] {
			t.Fatal("boundary moved")
		}
	}
	if m.V[4] == old.V[4] {
		t.Fatal("no smooth")
	}
}

func TestAdvancedBridge(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.F = m.F[:10] // remove one side
	c, e := ShellCopy(m, 0)
	if e != nil {
		t.Fatal(e)
	}
	out, e := PasteRegion(m, c, Vec{-4, 0, 0}, 1, 180)
	if e != nil {
		t.Fatal(e)
	}
	before := out.Clone()
	closed, e := BridgeBoundaries(out)
	if e != nil {
		t.Fatal(e)
	}
	if InspectMesh(closed) != (MeshHealth{}) || len(Shells(closed)) != 1 || !reflect.DeepEqual(out, before) {
		t.Fatal("bridge failed")
	}
	if _, e := BridgeBoundaries(m); e == nil {
		t.Fatal("single loop accepted")
	}
}
func TestAdvancedExtrudePreservesUV(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m, _, e := ProjectColors(m, []Ref{colorRef(angles[0], RGB{12, 45, 67})})
	if e != nil {
		t.Fatal(e)
	}
	out, e := ExtrudePlane(m, 2, .2)
	if e != nil {
		t.Fatal(e)
	}
	if !reflect.DeepEqual(out.UV[:len(m.F)], m.UV) {
		t.Fatal("original UV changed")
	}
	for _, uv := range out.UV[len(m.F):] {
		if uv.Texture != -1 {
			t.Fatal("new side texture invalid")
		}
	}
}
