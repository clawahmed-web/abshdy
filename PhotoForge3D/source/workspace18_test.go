package main

import "testing"

func Test18WorkspaceRoutes(t *testing.T) {
	for i, w := range workspaces18 {
		if ActiveWorkspace18(w.Panel, w.Tool, w.ModelPage, w.PreciseTab) != i {
			t.Fatal(i, w)
		}
	}
	if ActiveWorkspace18("model", "object", 2, 0) != 5 || ActiveWorkspace18("layers", "object", 0, 0) != 7 || ActiveWorkspace18("unknown", "object", 0, 0) != -1 {
		t.Fatal("legacy panel routes")
	}
}

func Test18WorkspaceSlots(t *testing.T) {
	for _, width := range []int{560, 573, 760, 1600} {
		end := 0
		for i := range workspaces18 {
			x, w := Slot18(width, len(workspaces18), i)
			if x < end || w < 50 || x+w > width {
				t.Fatal(width, i, x, w)
			}
			end = x + w
		}
		if end != width-3 {
			t.Fatal("last slot", end)
		}
	}
	if _, w := Slot18(20, 8, 0); w != 0 {
		t.Fatal("invalid width")
	}
}
