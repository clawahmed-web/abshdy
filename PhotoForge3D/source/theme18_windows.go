//go:build windows

package main

var focusedPanelTab18 = 0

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

func focusPanelTabOutline18(dc uintptr, x, y, w, h int) {
	accent := DefaultTheme18().Accent
	fill(dc, R(x, y, w, 2), accent)
	fill(dc, R(x, y+h-2, w, 2), accent)
	fill(dc, R(x, y, 2, h), accent)
	fill(dc, R(x+w-2, y, 2, h), accent)
}

func activePanelTabIndex18() int {
	switch panel {
	case "generate": return PanelTabIndex18("generate")
	case "edit": return PanelTabIndex18("edit")
	case "layers": return PanelTabIndex18("layers")
	case "model": return PanelTabIndex18("model")
	case "view": return PanelTabIndex18("view")
	case "studio15": return PanelTabIndex18("scene")
	default: return focusedPanelTab18
	}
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
	if i := PanelTabIndex18(key); i >= 0 { focusedPanelTab18 = i }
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
