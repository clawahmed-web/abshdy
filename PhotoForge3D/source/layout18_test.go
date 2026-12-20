package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func Test18LayoutSizes(t *testing.T) {
	l := DefaultLayout18()
	a, b, c := l.PanelSizes()
	if a != 205 || b != 270 || c != 158 || l.Version != 3 {
		t.Fatal(a, b, c, l.Version)
	}
	l.LeftWidth, l.RightWidth, l.TopHeight = 320, 390, 210
	a, b, c = l.PanelSizes()
	if a != 320 || b != 390 || c != 210 { t.Fatal(a, b, c) }
	l.HideReferences, l.HideProperties, l.HideShelf = true, true, true
	a, b, c = l.PanelSizes()
	if a != 0 || b != 0 || c != 88 { t.Fatal(a, b, c) }
}

func Test18LayoutResponsiveMinimumViewport(t *testing.T) {
	l := DefaultLayout18()
	l.LeftWidth, l.RightWidth = 360, 440
	left, right, top := l.PanelSizesFor18(1060, 700)
	if 1060-left-right-8 < 420 || left < 180 || right < 240 || top != 158 {
		t.Fatal(left, right, top)
	}
	left, right, top = l.PanelSizesFor18(1920, 1080)
	if left != 360 || right != 440 || top != 158 { t.Fatal(left, right, top) }
	l.TopHeight = 230
	_, _, top = l.PanelSizesFor18(1280, 700)
	if top != 230 { t.Fatal(top) }
}

func Test18LayoutPersistenceAndVersionOneMigration(t *testing.T) {
	p := filepath.Join(t.TempDir(), "layout.json")
	l := DefaultLayout18()
	l.HideReferences = true
	l.LeftWidth, l.RightWidth, l.TopHeight = 245, 315, 188
	if e := SaveLayout18(p, l); e != nil { t.Fatal(e) }
	got, e := ReadLayout18(p)
	if e != nil || !reflect.DeepEqual(got, l) { t.Fatal(got, e) }

	if e = os.WriteFile(p, []byte(`{"Version":1,"HideReferences":true,"HideProperties":false,"HideShelf":true}`), 0600); e != nil { t.Fatal(e) }
	got, e = ReadLayout18(p)
	want := DefaultLayout18()
	want.HideReferences, want.HideShelf = true, true
	if e != nil || !reflect.DeepEqual(got, want) { t.Fatal(got, want, e) }

	if e = os.WriteFile(p, []byte(`{"Version":9}`), 0600); e != nil { t.Fatal(e) }
	got, e = ReadLayout18(p)
	if e == nil || !reflect.DeepEqual(got, DefaultLayout18()) { t.Fatal(got, e) }
}

func Test18LayoutRejectsUnsafePanelWidths(t *testing.T) {
	p := filepath.Join(t.TempDir(), "layout.json")
	if e := SaveLayout18(p, Layout18{Version:3, LeftWidth:1, RightWidth:270, TopHeight:158}); e == nil {
		t.Fatal("invalid panel width accepted")
	}
	if e := os.WriteFile(p, []byte(`{"Version":3,"LeftWidth":9999,"RightWidth":270,"TopHeight":158}`), 0600); e != nil { t.Fatal(e) }
	if _, e := ReadLayout18(p); e == nil { t.Fatal("unsafe persisted layout accepted") }
}

func Test18LayoutV2MigrationAndDockPersistence(t *testing.T) {
	p := filepath.Join(t.TempDir(), "layout.json")
	if err := os.WriteFile(p, []byte(`{"Version":2,"HideProperties":true,"LeftWidth":250,"RightWidth":330,"TopHeight":190}`), 0600); err != nil { t.Fatal(err) }
	got, err := ReadLayout18(p)
	if err != nil { t.Fatal(err) }
	if got.Version != 3 || !got.HideProperties || got.LeftWidth != 250 || got.RightWidth != 330 || got.TopHeight != 190 {
		t.Fatalf("v2 migration lost preferences: %+v", got)
	}
	if err := SaveLayout18(p, got); err != nil { t.Fatal(err) }
	loaded, err := ReadLayout18(p)
	if err != nil { t.Fatal(err) }
	if !reflect.DeepEqual(loaded.Dock, DefaultPanelDockState18()) { t.Fatalf("default dock not persisted: %+v", loaded.Dock) }

	dock, err := DetachPanelTab18(loaded.Dock, "scene", "secondary")
	if err != nil { t.Fatal(err) }
	dock.Groups[0].Width, dock.Groups[1].Width = 285, 245
	loaded.Dock = dock
	if err := SaveLayout18(p, loaded); err != nil { t.Fatal(err) }
	reloaded, err := ReadLayout18(p)
	if err != nil { t.Fatal(err) }
	if !reflect.DeepEqual(reloaded.Dock, dock) { t.Fatalf("dock state did not round-trip: %+v", reloaded.Dock) }

	// Older v3 files have no per-group Width field; reading them supplies defaults.
	legacy := reloaded
	for i := range legacy.Dock.Groups { legacy.Dock.Groups[i].Width = 0 }
	legacyBytes, err := json.Marshal(legacy)
	if err != nil { t.Fatal(err) }
	if err := os.WriteFile(p, legacyBytes, 0600); err != nil { t.Fatal(err) }
	migrated, err := ReadLayout18(p)
	if err != nil { t.Fatal(err) }
	for _, group := range migrated.Dock.Groups {
		if group.Width != 250 { t.Fatalf("legacy group width was not defaulted: %+v", group) }
	}
}
