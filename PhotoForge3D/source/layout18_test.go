package main

import (
	"os"
	"path/filepath"
	"testing"
)

func Test18LayoutSizes(t *testing.T) {
	l := DefaultLayout18()
	a, b, c := l.PanelSizes()
	if a != 205 || b != 270 || c != 158 {
		t.Fatal(a, b, c)
	}
	l.HideReferences, l.HideProperties, l.HideShelf = true, true, true
	a, b, c = l.PanelSizes()
	if a != 0 || b != 0 || c != 88 {
		t.Fatal(a, b, c)
	}
}
func Test18LayoutPersistence(t *testing.T) {
	p := filepath.Join(t.TempDir(), "layout.json")
	l := DefaultLayout18()
	l.HideReferences = true
	if e := SaveLayout18(p, l); e != nil {
		t.Fatal(e)
	}
	l.HideShelf = true
	if e := SaveLayout18(p, l); e != nil {
		t.Fatal(e)
	}
	got, e := ReadLayout18(p)
	if e != nil || got != l {
		t.Fatal(got, e)
	}
	if e = os.WriteFile(p, []byte(`{"Version":9}`), 0600); e != nil {
		t.Fatal(e)
	}
	got, e = ReadLayout18(p)
	if e == nil || got != DefaultLayout18() {
		t.Fatal(got, e)
	}
}
