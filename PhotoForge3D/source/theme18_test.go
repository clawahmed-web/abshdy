package main

import "testing"

func Test18ThemePaletteContrastAndSeparation(t *testing.T) {
	theme := DefaultTheme18()
	if theme.Window == theme.Panel || theme.Panel == theme.Surface || theme.Button == theme.ButtonActive {
		t.Fatal("workspace surfaces and active controls need distinct colors")
	}
	if ContrastRatio18(theme.Text, theme.Window) < 7 || ContrastRatio18(theme.Text, theme.Button) < 5 {
		t.Fatal("text contrast below the theme target")
	}
	if ContrastRatio18(theme.Accent, theme.Panel) < 3 {
		t.Fatal("accent contrast below the theme target")
	}
	if theme.ButtonColor(false) != theme.Button || theme.ButtonColor(true) != theme.ButtonActive {
		t.Fatal("button state palette mismatch")
	}
}

func Test18PanelTabRegistryAndKeyboardOrder(t *testing.T) {
	want := []string{"generate", "edit", "layers", "model", "view", "scene"}
	got := PanelTabs18()
	if len(got) != len(want) { t.Fatal(got) }
	for i, key := range want {
		if got[i].Key != key || got[i].Label == "" || PanelTabIndex18(key) != i {
			t.Fatalf("tab %d mismatch: %+v", i, got[i])
		}
		shortcut, ok := PanelTabShortcut18(i)
		if !ok || shortcut != key { t.Fatalf("shortcut %d = %q/%v", i, shortcut, ok) }
	}
	if _, ok := PanelTabShortcut18(-1); ok { t.Fatal("negative shortcut accepted") }
	if _, ok := PanelTabShortcut18(len(want)); ok { t.Fatal("out-of-range shortcut accepted") }
	if PanelTabIndex18("unknown") != -1 { t.Fatal("unknown tab accepted") }
}
