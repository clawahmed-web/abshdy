package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func Test18StartupPath(t *testing.T) {
	if p, e := StartupPath18(nil); p != "" || e != nil {
		t.Fatal(p, e)
	}
	p := filepath.Join(t.TempDir(), "A project.PF3D")
	for _, args := range [][]string{{p}, {"--open", p}} {
		if got, e := StartupPath18(args); e != nil || got != p {
			t.Fatal(got, e)
		}
	}
	for _, args := range [][]string{{"--open"}, {"a.exe"}, {"-bad.pf3d"}, {"a.pf3d", "b.pf3d"}} {
		if _, e := StartupPath18(args); e == nil {
			t.Fatal("accepted invalid args", args)
		}
	}
}

var fixtureColors18 = []RGB{{240, 20, 20}, {20, 230, 20}, {20, 20, 240}, {240, 230, 20}}

func loadedFixture18(t *testing.T, path string) Project {
	t.Helper()
	m := cube13(t, Vec{})
	for i, f := range m.F {
		n := faceNormal(m, f)
		for j, c := range fixtureColors18 {
			_, _, o := basis(float64(j*90), 0)
			if n.dot(o) > .99 {
				m.F[i].Color = c
			}
		}
	}
	m, e := UnwrapTriangleAtlas(m)
	if e != nil {
		t.Fatal(e)
	}
	for i := range m.F {
		m.F[i].Color = RGB{185, 190, 203}
	}
	pr := Project{Mesh: m, Camera: Camera{Zoom: 1}, Resolution: 96, Studio: NewStudioScene(m)}
	b, e := json.Marshal(pr)
	if e != nil {
		t.Fatal(e)
	}
	if e = AtomicProject17(path, b); e != nil {
		t.Fatal(e)
	}
	got, e := ReadProject17(path)
	if e != nil || !reflect.DeepEqual(got, pr) {
		t.Fatal("project roundtrip failed", e)
	}
	if e := got.Studio.Check(got.Mesh); e != nil {
		t.Fatal(e)
	}
	return got
}

func assertFixturePixel18(t *testing.T, pix []uint32, j int) {
	t.Helper()
	if len(pix) != 160*160 {
		t.Fatal("invalid frame length", len(pix))
	}
	p := pix[80*160+80]
	c := RGB{uint8(p >> 16), uint8(p >> 8), uint8(p)}
	w := fixtureColors18[j]
	if (w.R > 100) != (c.R > 100) || (w.G > 100) != (c.G > 100) || (w.B > 100) != (c.B > 100) {
		t.Fatal("loaded texture color mismatch", j, c, w)
	}
}

func Test18LoadedProjectFixture(t *testing.T) {
	p := filepath.Join(t.TempDir(), "fixture.pf3d")
	pr := loadedFixture18(t, p)
	for i := range fixtureColors18 {
		c := Camera{Yaw: float64(i*90), Zoom: 1}
		assertFixturePixel18(t, Render(pr.Mesh, c, 160, 160, false, true, false, -1), i)
	}
	// Optional CI fixture export; ordinary regression tests stay in temp dirs.
	if dest := os.Getenv("PF_SMOKE_FIXTURE"); dest != "" {
		b, e := os.ReadFile(p)
		if e != nil {
			t.Fatal(e)
		}
		if e = AtomicProject17(dest, b); e != nil {
			t.Fatal(e)
		}
	}
}
