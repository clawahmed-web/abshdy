package main

import "testing"

func Test18PanelTabKeyboardTraversal(t *testing.T) {
	cases := []struct{ current, delta, count, want int }{
		{0, 1, 6, 1}, {5, 1, 6, 0}, {0, -1, 6, 5},
		{3, 2, 6, 5}, {3, -2, 6, 1}, {2, 12, 6, 2},
		{-1, 1, 6, -1}, {6, 1, 6, 6}, {2, 0, 6, 2}, {0, 1, 0, 0},
	}
	for _, tc := range cases {
		if got := PanelTabStep18(tc.current, tc.delta, tc.count); got != tc.want {
			t.Fatalf("PanelTabStep18(%d,%d,%d)=%d want %d", tc.current, tc.delta, tc.count, got, tc.want)
		}
	}
}

func Test18WorkspaceKeyboardTraversal(t *testing.T) {
	if got := WorkspaceStep18(7, 1, len(workspaces18)); got != 0 { t.Fatal(got) }
	if got := WorkspaceStep18(0, -1, len(workspaces18)); got != 7 { t.Fatal(got) }
	if got := WorkspaceStep18(3, 2, len(workspaces18)); got != 5 { t.Fatal(got) }
}
