//go:build windows

package main

import "path/filepath"

var layout18 = DefaultLayout18()
var layoutDrag18 = -1
var layoutDragBefore18 Layout18
var layoutDragWidth18 int

func loadLayout18() {
	if root, e := runtimeRoot(); e == nil {
		path := filepath.Join(root, "layout18.json")
		if l, e := ReadLayout18(path); e == nil {
			layout18 = l
			// Persist migrated v1/v2 preferences and normalized v3 dock defaults.
			_ = SaveLayout18(path, l)
			if i := panelGroupIndex18(layout18.Dock, layout18.Dock.FocusedGroup); i >= 0 {
				activatePanelTab18(layout18.Dock.Groups[i].Active)
			}
		}
	}
}

func persistLayout18(l Layout18) {
	layout18 = l
	root, e := runtimeRoot()
	if e == nil {
		e = SaveLayout18(filepath.Join(root, "layout18.json"), l)
	}
	if e != nil {
		setStatus("Layout changed; preferences not saved: " + e.Error())
	} else {
		setStatus("Layout saved | drag panel edges to resize; Ctrl+F1/F2/F3 toggles panels")
	}
}

func setLayout18(l Layout18) {
	if busy || dragging || studioRename {
		return
	}
	persistLayout18(l)
}

func toggleLayout18(i int) {
	l := layout18
	switch i {
	case 0:
		l.HideReferences = !l.HideReferences
	case 1:
		l.HideProperties = !l.HideProperties
	case 2:
		l.HideShelf = !l.HideShelf
	case 3:
		l = DefaultLayout18()
	}
	setLayout18(l)
}

func absLayout18(v int) int {
	if v < 0 { return -v }
	return v
}

// Splitter drags are independent of mesh/project undo and are saved as UI preferences.
func beginLayoutDrag18(x, y int) bool {
	if busy || dragging || studioRename || hwnd == 0 {
		return false
	}
	var client rect
	if u("GetClientRect", hwnd, ptr(&client)) == 0 {
		return false
	}
	w, h := int(client.R), int(client.B)
	left, right, top := layout18.PanelSizesFor18(w, h)
	if dockColumns18 >= 2 && w < 1140 { left = min(left,180) }
	if dockRenderedRightWidth18 > 0 { right = dockRenderedRightWidth18 }
	kind := -1
	if !layout18.HideReferences && absLayout18(x-left) <= 5 && y >= 43 && y < h-30 {
		kind = 0
	} else if !layout18.HideProperties && absLayout18(x-(w-right)) <= 5 && y >= 43 && y < h-30 {
		kind = 1
	} else if !layout18.HideShelf && absLayout18(y-top) <= 5 && x > left+4 && x < w-right-4 {
		kind = 2
	}
	if kind < 0 {
		return false
	}
	layoutDrag18 = kind
	layoutDragBefore18 = layout18
	layoutDragWidth18 = w
	return true
}

func updateLayoutDrag18(x, y int) {
	if layoutDrag18 < 0 { return }
	l := layoutDragBefore18
	left, right, _ := l.PanelSizesFor18(layoutDragWidth18, 0)
	if dockColumns18 >= 2 && layoutDragWidth18 < 1140 { left = min(left,180) }
	switch layoutDrag18 {
	case 0:
		maxWidth := min(360, layoutDragWidth18-8-right-420)
		l.LeftWidth = max(180, min(maxWidth, x))
	case 1:
		if dockColumns18 >= 2 && len(dockVisibleGroupIDs18) >= 2 {
			maxDock := max(480,layoutDragWidth18-left-8-320)
			total := max(480,min(maxDock,layoutDragWidth18-x))
			li := panelGroupIndex18(l.Dock,dockVisibleGroupIDs18[0])
			ri := panelGroupIndex18(l.Dock,dockVisibleGroupIDs18[1])
			if li >= 0 && ri >= 0 {
				leftStart,rightStart := l.Dock.Groups[li].Width,l.Dock.Groups[ri].Width
				if leftStart == 0 { leftStart=250 }
				if rightStart == 0 { rightStart=250 }
				startTotal := leftStart+rightStart
				leftWidth := leftStart*total/max(1,startTotal)
				leftWidth = max(240,min(400,leftWidth))
				rightWidth := total-leftWidth
				if rightWidth < 240 { rightWidth=240; leftWidth=total-rightWidth }
				if rightWidth > 400 { rightWidth=400; leftWidth=total-rightWidth }
				if leftWidth < 240 { leftWidth=240; rightWidth=total-leftWidth }
				if leftWidth > 400 { leftWidth=400; rightWidth=total-leftWidth }
				l.Dock.Groups[li].Width=leftWidth
				l.Dock.Groups[ri].Width=rightWidth
			}
		} else {
			maxWidth := min(440, layoutDragWidth18-8-left-420)
			l.RightWidth = max(240, min(maxWidth, layoutDragWidth18-x))
		}
	case 2:
		l.TopHeight = max(158, min(240, y))
	}
	layout18 = l
}

func finishLayoutDrag18(commit bool) {
	if layoutDrag18 < 0 { return }
	l := layout18
	before := layoutDragBefore18
	layoutDrag18 = -1
	layoutDragBefore18 = Layout18{}
	if commit {
		persistLayout18(l)
	} else {
		layout18 = before
		setStatus("Panel resize cancelled")
	}
}

func drawLayoutSplitters18(dc uintptr, w, h, left, right, top int) {
	grip := uint32(0x46515e)
	if !layout18.HideReferences {
		fill(dc, R(left-2, 43, 4, h-73), 0x303842)
		for y := h/2-12; y <= h/2+12; y += 6 {
			fill(dc, R(left-1, y, 2, 2), grip)
		}
	}
	if !layout18.HideProperties {
		x := w-right
		fill(dc, R(x-2, 43, 4, h-73), 0x303842)
		for y := h/2-12; y <= h/2+12; y += 6 {
			fill(dc, R(x-1, y, 2, 2), grip)
		}
	}
	if !layout18.HideShelf {
		fill(dc, R(left+4, top-2, max(0, w-left-right-8), 4), 0x303842)
		centerX := left + max(0, w-left-right-8)/2
		for x := centerX-12; x <= centerX+12; x += 6 {
			fill(dc, R(x, top-1, 2, 2), grip)
		}
	}
}

func drawLayout18(dc uintptr, x, y, width int) {
	labels := []string{"Refs", "Props", "Shelf", "Reset"}
	active := []bool{!layout18.HideReferences, !layout18.HideProperties, !layout18.HideShelf, false}
	for i, label := range labels {
		i := i
		offset, span := Slot18(width, len(labels), i)
		if span >= 36 {
			button(dc, x+offset, y, span, 26, label, active[i], func() { toggleLayout18(i) })
		}
	}
}

 
// persistDockActivePanel18 keeps the selected inspector tab in app preferences,
// independently from .pf3d project data. Existing groups are respected.
func persistDockActivePanel18(key string) {
	for _, group := range layout18.Dock.Groups {
		if panelGroupContains18(group, key) >= 0 {
			next, err := ActivatePanelTabInGroup18(layout18.Dock, group.ID, key)
			if err != nil { setStatus("Panel selection not saved: " + err.Error()); return }
			layout18.Dock = next
			if root, e := runtimeRoot(); e == nil {
				if e = SaveLayout18(filepath.Join(root, "layout18.json"), layout18); e != nil {
					setStatus("Panel selection changed; preferences not saved: " + e.Error())
				}
			}
			return
		}
	}
	setStatus("Panel is not assigned to a dock group")
}

 
func saveDockPreferences18() {
	if root, err := runtimeRoot(); err == nil {
		if err = SaveLayout18(filepath.Join(root, "layout18.json"), layout18); err != nil {
			setStatus("Dock changed; preferences not saved: " + err.Error())
		}
	}
}

func focusDockGroup18(id string) {
	i := panelGroupIndex18(layout18.Dock, id)
	if i < 0 || layout18.Dock.Groups[i].Detached { return }
	layout18.Dock.FocusedGroup = id
	key := layout18.Dock.Groups[i].Active
	saveDockPreferences18()
	activatePanelTab18(key)
}

func splitActiveDockPanel18() {
	i := panelGroupIndex18(layout18.Dock, layout18.Dock.FocusedGroup)
	if i < 0 { return }
	key := layout18.Dock.Groups[i].Active
	newID := ""
	for n := 2; n <= len(panelGroupKeys18)+1; n++ {
		candidate := "group-" + string(rune('0'+n))
		if panelGroupIndex18(layout18.Dock, candidate) < 0 { newID = candidate; break }
	}
	if newID == "" { setStatus("Maximum panel groups reached"); return }
	next, err := SplitPanelTab18(layout18.Dock, key, newID)
	if err != nil { setStatus(err.Error()); return }
	layout18.Dock = next
	saveDockPreferences18()
	activatePanelTab18(key)
}

func moveActiveDockPanel18() {
	i := panelGroupIndex18(layout18.Dock, layout18.Dock.FocusedGroup)
	if i < 0 || DockedPanelGroupCount18(layout18.Dock) < 2 {
		setStatus("Create another docked panel group before moving tabs")
		return
	}
	key := layout18.Dock.Groups[i].Active
	target := -1
	for j, group := range layout18.Dock.Groups {
		if j == i || group.Detached { continue }
		if target < 0 || group.ID == "main" { target = j }
		if group.ID == "main" { break }
	}
	if target < 0 { setStatus("No other docked panel group available"); return }
	next, err := MovePanelTab18(layout18.Dock, key, layout18.Dock.Groups[target].ID, -1)
	if err != nil { setStatus(err.Error()); return }
	layout18.Dock = next
	saveDockPreferences18()
	activatePanelTab18(key)
}

func floatActiveDockPanel18() {
	if floatingWindow18 != 0 { setStatus("Only one floating inspector window is supported currently"); return }
	i:=panelGroupIndex18(layout18.Dock,layout18.Dock.FocusedGroup)
	if i<0 { return }
	key:=layout18.Dock.Groups[i].Active
	baseID:="floating-"+key
	groupID:=baseID
	for n:=2;panelGroupIndex18(layout18.Dock,groupID)>=0;n++ {
		groupID=baseID+"-"+string(rune('0'+n))
	}
	next,err:=DetachPanelTab18(layout18.Dock,key,groupID)
	if err!=nil { setStatus(err.Error()); return }
	layout18.Dock=next
	floatingGroupID18=groupID
	saveDockPreferences18()
	if sourceIndex:=panelGroupIndex18(layout18.Dock,layout18.Dock.FocusedGroup);sourceIndex>=0 {
		activatePanelTab18(layout18.Dock.Groups[sourceIndex].Active)
	}
	if !createFloatingInspector18() {
		if restored,e:=DockPanelGroup18(layout18.Dock,groupID);e==nil {
			layout18.Dock=restored
			if restoredIndex:=panelGroupIndex18(layout18.Dock,groupID);restoredIndex>=0 {
				activatePanelTab18(layout18.Dock.Groups[restoredIndex].Active)
			}
		}
		floatingGroupID18=""
		saveDockPreferences18()
		setStatus("Could not create floating inspector window")
		return
	}
	setStatus("Detached "+key+" panel into a floating window")
}

func dockFloatingPanelGroup18() {
	if floatingGroupID18=="" { return }
	groupID:=floatingGroupID18
	next,err:=DockPanelGroup18(layout18.Dock,groupID)
	if err!=nil { setStatus(err.Error()); return }
	layout18.Dock=next
	floatingGroupID18=""
	saveDockPreferences18()
	i:=panelGroupIndex18(layout18.Dock,groupID)
	if i>=0 { activatePanelTab18(layout18.Dock.Groups[i].Active) }
	if floatingWindow18!=0 { u("DestroyWindow",floatingWindow18) }
	setStatus("Floating inspector docked")
}
