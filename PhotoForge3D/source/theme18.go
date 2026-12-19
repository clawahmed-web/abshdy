package main

import "math"

type Theme18 struct {
	Window, Topbar, Panel, Surface uint32
	Button, ButtonActive, Border, Accent uint32
	Text, Muted, Status uint32
}

func DefaultTheme18() Theme18 {
	return Theme18{
		Window: 0x20252d, Topbar: 0x1b2028, Panel: 0x272e37, Surface: 0x222831,
		Button: 0x343d48, ButtonActive: 0x1f6282, Border: 0x46515e, Accent: 0xe8b45d,
		Text: 0xf1f4f8, Muted: 0xa9b6c5, Status: 0x1c222b,
	}
}

func (t Theme18) ButtonColor(active bool) uint32 {
	if active { return t.ButtonActive }
	return t.Button
}

type PanelTab18 struct { Key, Label string }

func PanelTabs18() []PanelTab18 {
	return []PanelTab18{
		{Key:"generate", Label:"Gen"},
		{Key:"edit", Label:"Edit"},
		{Key:"layers", Label:"Layers"},
		{Key:"model", Label:"Model"},
		{Key:"view", Label:"View"},
		{Key:"scene", Label:"Scene"},
	}
}

func PanelTabIndex18(key string) int {
	for i, tab := range PanelTabs18() {
		if tab.Key == key { return i }
	}
	return -1
}

func PanelTabShortcut18(index int) (string, bool) {
	tabs := PanelTabs18()
	if index < 0 || index >= len(tabs) { return "", false }
	return tabs[index].Key, true
}

func colorLuminance18(rgb uint32) float64 {
	channel := func(v uint32) float64 {
		c := float64(v) / 255
		if c <= .04045 { return c / 12.92 }
		return math.Pow((c+.055)/1.055, 2.4)
	}
	r, g, b := (rgb>>16)&255, (rgb>>8)&255, rgb&255
	return .2126*channel(r) + .7152*channel(g) + .0722*channel(b)
}

func ContrastRatio18(a, b uint32) float64 {
	x, y := colorLuminance18(a), colorLuminance18(b)
	if x < y { x, y = y, x }
	return (x+.05)/(y+.05)
}
