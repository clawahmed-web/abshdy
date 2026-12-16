package main

import (
	"encoding/binary"
	"encoding/json"
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
	"path/filepath"
	"testing"
)

func sample(t *testing.T, ang Angle) Ref {
	t.Helper()
	im := image.NewNRGBA(image.Rect(0, 0, 100, 100))
	for y := 0; y < 100; y++ {
		for x := 0; x < 100; x++ {
			if (x-50)*(x-50)+(y-50)*(y-50) < 38*38 {
				im.SetNRGBA(x, y, color.NRGBA{60, 160, 220, 255})
			}
		}
	}
	r, e := MakeRef(im, "circle", "", ang)
	if e != nil {
		t.Fatal(e)
	}
	return r
}
func TestSingle(t *testing.T) {
	m, e := Generate([]Ref{sample(t, angles[0])}, 32)
	if e != nil || len(m.F) == 0 {
		t.Fatal(e)
	}
	for _, v := range m.V {
		if math.Abs(v.Y) > .43 {
			t.Fatal("unexpected depth")
		}
	}
}
func TestMulti(t *testing.T) {
	m, e := Generate([]Ref{sample(t, angles[0]), sample(t, angles[1]), sample(t, angles[4])}, 32)
	if e != nil || len(m.F) == 0 {
		t.Fatal(e)
	}
	v := 0.
	for _, f := range m.F {
		for _, i := range []int{f.A, f.B, f.C} {
			if i < 0 || i >= len(m.V) {
				t.Fatal("invalid index")
			}
		}
		v += m.V[f.A].dot(m.V[f.B].cross(m.V[f.C])) / 6
	}
	if v <= 0 {
		t.Fatal("invalid outward winding")
	}
	t.Logf("%d vertices, %d triangles, volume %.3f", len(m.V), len(m.F), v)
}
func TestBackground(t *testing.T) {
	im := image.NewNRGBA(image.Rect(0, 0, 100, 100))
	for y := 0; y < 100; y++ {
		for x := 0; x < 100; x++ {
			c := color.NRGBA{255, 255, 255, 255}
			if x > 20 && x < 80 && y > 10 && y < 90 {
				c = color.NRGBA{40, 90, 130, 255}
			}
			im.SetNRGBA(x, y, c)
		}
	}
	r, e := MakeRef(im, "white", "", angles[0])
	if e != nil {
		t.Fatal(e)
	}
	if ok, _ := r.sample(Vec{}); !ok {
		t.Fatal("missing foreground")
	}
	if ok, _ := r.sample(Vec{.99, 0, .99}); ok {
		t.Fatal("background remains")
	}
}
func TestEmpty(t *testing.T) {
	if _, e := Generate(nil, 32); e == nil {
		t.Fatal("accepted no reference")
	}
}
func TestEdits(t *testing.T) {
	m, _ := Generate([]Ref{sample(t, angles[0])}, 24)
	copy := m.Clone()
	m.Smooth()
	m.Transform(Vec{1, 0, 0}, 1, 0)
	if m.V[0] == copy.V[0] {
		t.Fatal("edit failed")
	}
	if len(m.F) != len(copy.F) {
		t.Fatal("topology changed")
	}
}
func TestExports(t *testing.T) {
	m, _ := Generate([]Ref{sample(t, angles[0])}, 24)
	for _, ext := range []string{".glb", ".obj", ".stl"} {
		p := filepath.Join(t.TempDir(), "mesh"+ext)
		if e := Export(m, p); e != nil {
			t.Fatal(e)
		}
		b, e := os.ReadFile(p)
		if e != nil || len(b) == 0 {
			t.Fatal("empty file")
		}
		switch ext {
		case ".glb":
			if string(b[:4]) != "glTF" || int(binary.LittleEndian.Uint32(b[8:12])) != len(b) {
				t.Fatal("bad GLB header")
			}
			n := binary.LittleEndian.Uint32(b[12:16])
			var j map[string]any
			if e := json.Unmarshal(b[20:20+n], &j); e != nil {
				t.Fatal(e)
			}
		case ".stl":
			if len(b) != 84+50*len(m.F) {
				t.Fatal("bad STL length")
			}
		case ".obj":
			if b[0] != '#' {
				t.Fatal("bad OBJ")
			}
		}
	}
}
func TestRender(t *testing.T) {
	m, _ := Generate([]Ref{sample(t, angles[0])}, 32)
	p := Render(m, Camera{Yaw: 25, Pitch: 18, Zoom: 1}, 600, 480, false, true, false, -1)
	q := Render(Mesh{}, Camera{Yaw: 25, Pitch: 18, Zoom: 1}, 600, 480, false, true, false, -1)
	n := 0
	for i := range p {
		if p[i] != q[i] {
			n++
		}
	}
	if n < 1000 {
		t.Fatalf("no rendered mesh: %d pixels", n)
	}
}
func TestDemo(t *testing.T) {
	// Generate deterministic fixture images in memory. No private/local samples
	// are required in a clean checkout; all generated output is temporary.
	r := []Ref{sample(t, angles[0]), sample(t, angles[1]), sample(t, angles[2])}
	dir := t.TempDir()
	m, e := Generate(r, 48)
	if e != nil {
		t.Fatal(e)
	}
	m.Smooth()
	m.Smooth()
	t.Logf("Demo: %d vertices, %d triangles", len(m.V), len(m.F))
	if e = Export(m, filepath.Join(dir, "Demo.glb")); e != nil {
		t.Fatal(e)
	}
	c := Camera{Yaw: 25, Pitch: 18, Zoom: 1.18}
	p := Render(m, c, 840, 620, false, true, false, -1)
	im := image.NewRGBA(image.Rect(0, 0, 840, 620))
	for i, x := range p {
		im.SetRGBA(i%840, i/840, color.RGBA{uint8(x >> 16), uint8(x >> 8), uint8(x), 255})
	}
	f, e := os.Create(filepath.Join(dir, "Engine_preview.png"))
	if e != nil {
		t.Fatal(e)
	}
	defer f.Close()
	if e = png.Encode(f, im); e != nil {
		t.Fatal(e)
	}
}
