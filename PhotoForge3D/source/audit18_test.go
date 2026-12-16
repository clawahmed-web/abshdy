package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func Test18FourAngleTextureAudit(t *testing.T) {
	m := cube13(t, Vec{})
	colors := []RGB{{240, 20, 20}, {20, 230, 20}, {20, 20, 240}, {240, 230, 20}}
	for i, f := range m.F {
		n := faceNormal(m, f)
		for j := range colors {
			_, _, o := basis(float64(j*90), 0)
			if n.dot(o) > .99 {
				m.F[i].Color = colors[j]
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
	before := m.Clone()
	views, e := FourViews(m, 160, true)
	if e != nil {
		t.Fatal(e)
	}
	for j, v := range views {
		c := v.RGBAAt(80, 80)
		want := colors[j]
		if (want.R > 100) != (c.R > 100) || (want.G > 100) != (c.G > 100) || (want.B > 100) != (c.B > 100) {
			t.Fatal(j, c, want)
		}
	}
	report, e := ColorAudit18(m)
	if e != nil || report.ObservedFaces != 8 || report.UnobservedFaces != 4 || len(report.Views) != 4 {
		t.Fatal(report, e)
	}
	for _, v := range report.Views {
		if v.VisibleFaces != 2 || v.VisiblePixels == 0 || v.TexturedPixels != v.VisiblePixels || v.FlatColorPixels != 0 || v.NearGrayPixels != 0 {
			t.Fatal(v)
		}
	}
	if !reflect.DeepEqual(m, before) {
		t.Fatal("mesh changed")
	}
}
func Test18AuditFlatAndSave(t *testing.T) {
	m := cube13(t, Vec{})
	for i := range m.F {
		m.F[i].Color = RGB{150, 150, 150}
	}
	p := filepath.Join(t.TempDir(), "audit.json")
	if e := SaveColorAudit18(m, p); e != nil {
		t.Fatal(e)
	}
	b, e := os.ReadFile(p)
	if e != nil {
		t.Fatal(e)
	}
	var r ColorAuditReport18
	if e = json.Unmarshal(b, &r); e != nil {
		t.Fatal(e)
	}
	for _, v := range r.Views {
		if v.FlatColorPixels != v.VisiblePixels || v.TexturedPixels != 0 || v.NearGrayPixels != v.VisiblePixels {
			t.Fatal(v)
		}
	}
}
