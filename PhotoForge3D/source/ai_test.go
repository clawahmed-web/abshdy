package main

import (
	"encoding/json"
	"math"
	"os"
	"path/filepath"
	"testing"
)

func testAIShape() Mesh {
	return Mesh{V: []Vec{{0, 0, 0}, {1, 0, 0}, {0, 1, 0}, {0, 0, 1}}, F: []Triangle{{0, 2, 1, RGB{255, 0, 0}}, {0, 1, 3, RGB{0, 255, 0}}, {1, 2, 3, RGB{0, 0, 255}}, {2, 0, 3, RGB{255, 255, 0}}}}
}
func TestAIValidation(t *testing.T) {
	m := testAIShape()
	if e := validateAI(m); e != nil {
		t.Fatal(e)
	}
	m.F[0].A = 99
	if validateAI(m) == nil {
		t.Fatal("accepted invalid face")
	}
	m = testAIShape()
	m.V[0].X = math.NaN()
	if validateAI(m) == nil {
		t.Fatal("accepted NaN")
	}
}
func TestAIReadExport(t *testing.T) {
	d := t.TempDir()
	p := filepath.Join(d, "mesh.json")
	b, _ := json.Marshal(testAIShape())
	if e := os.WriteFile(p, b, 0600); e != nil {
		t.Fatal(e)
	}
	m, e := readAI(p)
	if e != nil {
		t.Fatal(e)
	}
	if m.F[0].Color.R != 255 {
		t.Fatal("color lost")
	}
	for _, ext := range []string{"glb", "obj", "stl"} {
		if e = Export(m, filepath.Join(d, "test."+ext)); e != nil {
			t.Fatal(e)
		}
	}
}
func TestAIResolution(t *testing.T) {
	for n, w := range map[int]int{32: 96, 96: 96, 128: 128, 160: 160, 200: 160} {
		if aiResolution(n) != w {
			t.Fatal(n)
		}
	}
}
func TestAIMissingRuntime(t *testing.T) {
	m, e := runAI(t.TempDir(), "missing.png", 96, func(string) {})
	if e == nil || len(m.V) != 0 {
		t.Fatal("must not generate fallback mesh")
	}
}
