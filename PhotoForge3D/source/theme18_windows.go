//go:build windows

package main

func tabButton18(dc uintptr, x, y, w, h int, label string, active bool, fn func()) {
	theme := DefaultTheme18()
	r := R(x, y, w, h)
	fill(dc, r, theme.ButtonColor(active))
	fill(dc, R(x, y, w, 1), theme.Border)
	fill(dc, R(x, y+h-1, w, 1), theme.Border)
	if active {
		fill(dc, R(x, y, w, 3), theme.Accent)
	}
	textWidth := len([]rune(label)) * 7
	txt(dc, x+max(2, (w-textWidth)/2), y+(h-17)/2, label, theme.Text, true)
	buttons = append(buttons, Button{r, label, fn, active})
}

func panelTabActive18(key string) bool {
	switch key {
	case "generate":
		return panel == "generate"
	case "edit":
		return panel == "edit"
	case "layers":
		return panel == "layers"
	case "model":
		return panel == "model"
	case "view":
		return panel == "view"
	case "scene":
		return panel == "studio15"
	}
	return false
}

func activatePanelTab18(key string) {
	switch key {
	case "generate":
		panel = "generate"
	case "edit":
		panel = "edit"
	case "layers":
		panel = "layers"
		setTool("object")
		photo, wire = true, false
	case "model":
		showModel()
	case "view":
		panel = "view"
	case "scene":
		panel = "studio15"
		studioPage = 3
		transformPage18 = false
		studioRename, outlinerEditing18 = false, false
	default:
		return
	}
	setStatus("Workspace panel: " + map[string]string{
		"generate":"Generate", "edit":"Edit", "layers":"Layers",
		"model":"Model", "view":"View", "scene":"Scene / Outliner",
	}[key] + " | Ctrl+Shift+1..6")
	invalidate()
}
