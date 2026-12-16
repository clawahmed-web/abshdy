package main

import (
	"reflect"
	"testing"
)

func Test18ColorRegionsPartition(t *testing.T) {
	m := cube13(t, Vec{})
	for i := range m.F {
		if i < 6 {
			m.F[i].Color = RGB{220, 20, 30}
		} else {
			m.F[i].Color = RGB{20, 40, 220}
		}
	}
	original := m.Clone()
	r, e := AutoColorRegions18(m, 8)
	if e != nil || len(r) != 2 {
		t.Fatal(r, e)
	}
	for i := range m.F {
		n := 0
		for _, v := range r {
			if v.Enabled {
				t.Fatal("enabled by default")
			}
			if v.Mask[i] {
				n++
				if v.Color != m.F[i].Color {
					t.Fatal("wrong color")
				}
			}
		}
		if n != 1 {
			t.Fatal("partition", i, n)
		}
	}
	again, e := AutoColorRegions18(m, 8)
	if e != nil || !reflect.DeepEqual(r, again) || !reflect.DeepEqual(m, original) || !reflect.DeepEqual(m, ApplyRegions17(m, r)) {
		t.Fatal("not deterministic or non-destructive", e)
	}
}
func Test18ColorRegionsUVAndLimits(t *testing.T) {
	m := cube13(t, Vec{})
	for i := range m.F {
		m.F[i].Color = RGB{30, 170, 80}
	}
	m, e := UnwrapTriangleAtlas(m)
	if e != nil {
		t.Fatal(e)
	}
	for i := range m.F {
		m.F[i].Color = RGB{255, 0, 0}
	}
	r, e := AutoColorRegions18(m, 8)
	if e != nil || len(r) != 1 || r[0].Color != (RGB{30, 170, 80}) {
		t.Fatal(r, e)
	}
	if _, e = AutoColorRegions18(m, 0); e == nil {
		t.Fatal("invalid limit accepted")
	}
	m.Textures[0] = []byte("invalid")
	if _, e = AutoColorRegions18(m, 8); e == nil {
		t.Fatal("invalid texture accepted")
	}
}
