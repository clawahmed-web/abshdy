package main

import (
	"image"
	"image/color"
	"reflect"
	"testing"
)

func Test18SemanticViews(t *testing.T) {
	m := cube13(t, Vec{})
	before := m.Clone()
	views, e := PrepareSemantic18(m, t.TempDir())
	if e != nil || len(views) != 4 {
		t.Fatal(e)
	}
	seen := map[int]bool{}
	for i := range views {
		v := &views[i]
		v.Mask = image.NewGray(image.Rect(0, 0, semanticSize18, semanticSize18))
		for k, id := range v.IDs {
			if id >= 0 {
				seen[id] = true
				v.Mask.SetGray(k%semanticSize18, k/semanticSize18, color.Gray{Y: 3})
			}
		}
	}
	regions, n, e := SemanticRegions18(m, views)
	if e != nil || len(regions) != 1 || regions[0].Name != "AI Clothes" || regions[0].Enabled || n != len(seen) || n >= len(m.F) || n == 0 || !reflect.DeepEqual(m, before) {
		t.Fatal(n, seen, e)
	}
	for i, on := range regions[0].Mask {
		if on != seen[i] {
			t.Fatal(i, on)
		}
	}
}
func Test18SemanticRejectAndUncertain(t *testing.T) {
	m := cube13(t, Vec{})
	views := make([]SemanticView18, 4)
	for i := range views {
		v := &views[i]
		v.IDs = make([]int, semanticSize18*semanticSize18)
		for k := range v.IDs {
			v.IDs[k] = -1
		}
		v.Mask = image.NewGray(image.Rect(0, 0, semanticSize18, semanticSize18))
		v.IDs[0], v.IDs[1], v.IDs[2] = 0, 0, 0
		v.Mask.SetGray(0, 0, color.Gray{Y: 1})
		v.Mask.SetGray(1, 0, color.Gray{Y: 2})
		v.Mask.SetGray(2, 0, color.Gray{Y: 3})
	}
	r, n, e := SemanticRegions18(m, views)
	if e != nil || n != 0 || len(r) != 0 {
		t.Fatal(r, n, e)
	}
	views[0].Mask.SetGray(0, 0, color.Gray{Y: 9})
	if _, _, e = SemanticRegions18(m, views); e == nil {
		t.Fatal("accepted invalid label")
	}
}
