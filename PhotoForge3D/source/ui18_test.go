package main

import (
	"errors"
	"reflect"
	"testing"
)

func Test18GenerationMethodsAreExplainedAndCycle(t *testing.T) {
	want := []string{"project", "shape", "trellis", "color", "local"}
	got := "project"
	for _, mode := range want {
		info := GenerationMethodInfo18(got)
		if info.Mode != mode || info.Label == "" || info.Description == "" || info.Detail == "" {
			t.Fatalf("missing method explanation for %q: %+v", mode, info)
		}
		got = NextGenerationMode18(got)
	}
	if got != "project" {
		t.Fatal("method cycle did not return to its start", got)
	}
}

func Test18ToolShelfDefaultsToBasicTools(t *testing.T) {
	basic := ToolShelfLabels18(false)
	advanced := ToolShelfLabels18(true)
	if !reflect.DeepEqual(basic, []string{"Orbit", "Move", "Rotate", "Scale", "More tools"}) {
		t.Fatal(basic)
	}
	if len(advanced) != 9 || advanced[len(advanced)-1] != "Basic" {
		t.Fatal(advanced)
	}
	if ToolHint18("object", "orbit", "") == ToolHint18("object", "rotate", "") {
		t.Fatal("orbit camera action must be distinguished from object rotation")
	}
	if ModelPageHelp18(1) == "" || ModelPageHelp18(99) == "" {
		t.Fatal("model pages need plain-language help")
	}
}

func Test18ZeroGPUDurationFallbackDetection(t *testing.T) {
	err := errors.New("The requested GPU duration (360s) is larger than the maximum allowed.")
	if !ShouldFallbackToShape18("color", err) || !ShouldFallbackToShape18("trellis", err) {
		t.Fatal("360s ZeroGPU rejection must trigger shape-only fallback")
	}
	if ShouldFallbackToShape18("shape", err) || ShouldFallbackToShape18("local", err) || ShouldFallbackToShape18("color", errors.New("network timeout")) {
		t.Fatal("unrelated errors must not trigger a remote retry")
	}
	if FriendlyAIError18(err) == err.Error() {
		t.Fatal("remote GPU limit should be explained to the user")
	}
}

func Test18PaintAllFacesPreservesGeometryAndUV(t *testing.T) {
	m, _, err := ProjectColors(testAIShape(), []Ref{colorRef(angles[0], RGB{20, 40, 60})})
	if err != nil {
		t.Fatal(err)
	}
	before := m.Clone()
	want := RGB{255, 190, 35}
	if err := PaintAllFaces18(&m, want); err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(m.V, before.V) || len(m.F) != len(before.F) || len(m.UV) != len(before.UV) {
		t.Fatal("whole-model color changed geometry or array sizes")
	}
	for i, f := range m.F {
		if f.Color != want || f.A != before.F[i].A || f.B != before.F[i].B || f.C != before.F[i].C {
			t.Fatalf("face %d color or topology mismatch", i)
		}
		if m.UV[i].Texture != -1 || m.UV[i].Points != before.UV[i].Points {
			t.Fatalf("face %d UV coordinates were not preserved", i)
		}
	}
	if !reflect.DeepEqual(m.Textures, before.Textures) || !reflect.DeepEqual(m.Layers, before.Layers) || !reflect.DeepEqual(m.Surface, before.Surface) {
		t.Fatal("base fill must not delete material assets or editable overlays")
	}
}

func Test18PaintAllFacesRejectsInvalidUVWithoutMutation(t *testing.T) {
	m := primitiveMesh(t, "cube")
	m.UV = []FaceUV{{}}
	before := m.Clone()
	if err := PaintAllFaces18(&m, RGB{1, 2, 3}); err == nil {
		t.Fatal("expected malformed UV rejection")
	}
	if !reflect.DeepEqual(m, before) {
		t.Fatal("failed color operation partially mutated the mesh")
	}
}

func Test18HideColorOverlaysForVisiblePaint(t *testing.T) {
	m := Mesh{V: []Vec{{0,0,0},{1,0,0},{0,1,0}}, F: []Triangle{{0,1,2,neutral}}, Layers: []PhotoLayer{{Visible:true},{Visible:false}}, Surface: &SurfaceMaterial{Visible:true}}
	if !HideColorOverlays18(&m) {
		t.Fatal("visible overlays should be hidden")
	}
	if m.Surface.Visible || m.Layers[0].Visible || m.Layers[1].Visible {
		t.Fatal("visible overlays remain visible")
	}
	if len(m.Layers) != 2 || m.Surface == nil {
		t.Fatal("overlays were deleted instead of hidden")
	}
	if HideColorOverlays18(&m) {
		t.Fatal("second hide should be a no-op")
	}
}
