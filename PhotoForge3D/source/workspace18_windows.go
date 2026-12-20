//go:build windows

package main

func switchWorkspace18(i int) {
	if i < 0 || i >= len(workspaces18) || busy || dragging || studioRename {
		return
	}
	w := workspaces18[i]
	if w.Panel == "studio15" && len(mesh.F) == 0 {
		setStatus("Generate or import a mesh before animation")
		return
	}
	stopStudio()
	outlinerEditing18 = false
	studioAdd, studioHeadSet = false, false
	poseTool, regionMode17 = "", ""
	materialBrush = false
	modPreview = nil
	modelArmed = "select"
	setTool(w.Tool)
	panel = w.Panel
	// Keep the dock's active tab synchronized with workspaces that map to an
	// existing inspector page. Studio is represented by the Scene tab.
	dockKey := w.Panel
	if dockKey == "studio15" { dockKey = "scene" }
	if dockKey == "generate" || dockKey == "edit" || dockKey == "model" || dockKey == "layers" || dockKey == "view" || dockKey == "scene" {
		if next, err := ActivatePanelTabInGroup18(layout18.Dock, layout18.Dock.FocusedGroup, dockKey); err == nil {
			layout18.Dock = next
			saveDockPreferences18()
		}
	}
	if panel == "model" {
		modelPage, preciseTab = w.ModelPage, w.PreciseTab
	}
	if panel == "studio15" {
		openStudio()
		studioPage = w.StudioPage
	}
	if panel == "material" || w.Tool == "paint" || i == 5 {
		photo, wire = true, false
	}
	setStatus("Workspace: " + w.Name + " | Ctrl+1–8 to switch")
}

func drawWorkspaces18(dc uintptr, x, y, width int) {
	active := ActiveWorkspace18(panel, toolMode, modelPage, preciseTab)
	for i, w := range workspaces18 {
		i := i
		offset, span := Slot18(width, len(workspaces18), i)
		if span > 0 {
			button(dc, x+offset, y, span, 26, w.Name, i == active, func() { switchWorkspace18(i) })
		}
	}
}
