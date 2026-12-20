//go:build windows

package main

import (
	"fmt"
	"math"
	"path/filepath"
	"reflect"
	"runtime"
	"strings"
	"syscall"
	"testing"
	"unsafe"
)

// Native HWND and GDI WM_PAINT; actual WM_LBUTTONDOWN/UP and keyboard
// messages traverse the production window procedure. No physical mouse,
// external UIA driver, screenshot comparison or modal dialog is simulated.
func Test18NativeSceneWidgets(t *testing.T) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if hwnd != 0 {t.Fatal("unexpected existing app window")}
	oldGPU, oldRecovery := gpu18Enabled, recoveryOn17
	oldAdvanced, oldEngine, oldPaint := advancedShelf18, engineMode, paintIndex
	oldModelPage, oldModelKind := modelPage, modelKind
	oldTransformPage, oldTransformMode := transformPage18, transformMode18
	oldCamera := camera
	gpu18Enabled, recoveryOn17 = false, false
	advancedShelf18 = false
	defer func() {
		gpu18Enabled, recoveryOn17 = oldGPU, oldRecovery
		advancedShelf18, engineMode, paintIndex = oldAdvanced, oldEngine, oldPaint
		modelPage, modelKind = oldModelPage, oldModelKind
		transformPage18, transformMode18 = oldTransformPage, oldTransformMode
		camera = oldCamera
	}()
	p:=sceneFixture18M(t,0)
	layout18=DefaultLayout18()
	inst,_,_:=kernel.NewProc("GetModuleHandleW").Call(0)
	name:=wide("PhotoForgeNativeSceneTest18M")
	wc:=wndclass{Size:uint32(unsafe.Sizeof(wndclass{})),Style:3,Proc:syscall.NewCallback(wnd),Instance:inst,Cursor:u("LoadCursorW",0,32512),Class:ptr(name)}
	if u("RegisterClassExW",ptr(&wc))==0 {t.Fatal("register native test window")}
	defer u("UnregisterClassW",ptr(name),inst)
	font=g("CreateFontW",i32(-16),0,0,0,600,0,0,0,1,0,0,5,0,str("Segoe UI"))
	smallFont=g("CreateFontW",i32(-14),0,0,0,400,0,0,0,1,0,0,5,0,str("Segoe UI"))
	defer func(){g("DeleteObject",font);g("DeleteObject",smallFont);font,smallFont=0,0}()
	hwnd=u("CreateWindowExW",0,ptr(name),str("PhotoForge widget test"),0x00cf0000,20,20,1280,850,0,0,inst,0)
	if hwnd==0 {t.Fatal("create native HWND")}
	mainHWND18=hwnd
	defer func(){
		for _,window:=range append([]*FloatingInspector18(nil),floatingInspectors18...){dockFloatingPanelGroup18(window.GroupID)}
		mainHWND18=0
		u("DestroyWindow",hwnd)
		hwnd=0
		var m msg
		u("PeekMessageW",ptr(&m),0,0x12,0x12,1)
		buttons=nil
		mesh=Mesh{}
		studio=StudioScene{}
		clearPrecision()
		resetOutliner18()
	}()
	applyProject17(p)
	u("ShowWindow",hwnd,5)
	refresh:=func(){t.Helper();invalidate();u("UpdateWindow",hwnd);if len(buttons)==0{t.Fatal("WM_PAINT did not draw widgets")}}
	refresh()
	clickPoint:=func(x,y int){
		t.Helper()
		l:=uintptr(uint32(uint16(x))|uint32(uint16(y))<<16)
		u("SendMessageW",hwnd,0x201,1,l)
		u("SendMessageW",hwnd,0x202,0,l)
		refresh()
	}
	splitterDrag := func(x1, y1, x2, y2 int) {
		t.Helper()
		l1 := uintptr(uint32(uint16(x1)) | uint32(uint16(y1))<<16)
		l2 := uintptr(uint32(uint16(x2)) | uint32(uint16(y2))<<16)
		u("SendMessageW", hwnd, 0x201, 1, l1)
		if layoutDrag18 < 0 { t.Fatalf("panel splitter did not capture at %d,%d", x1, y1) }
		u("SendMessageW", hwnd, 0x200, 1, l2)
		u("SendMessageW", hwnd, 0x202, 0, l2)
		refresh()
	}
	dragPoint := func(x1, y1, x2, y2 int) {
		t.Helper()
		l1 := uintptr(uint32(uint16(x1)) | uint32(uint16(y1))<<16)
		l2 := uintptr(uint32(uint16(x2)) | uint32(uint16(y2))<<16)
		for _, b := range buttons {
			if in(b.r, x1, y1) { t.Fatalf("gizmo handle overlaps button %q at %d,%d", b.label, x1, y1) }
		}
		if !in(viewport, x1, y1) { t.Fatalf("gizmo handle is outside viewport at %d,%d: %+v", x1, y1, viewport) }
		u("SendMessageW", hwnd, 0x201, 1, l1)
		if !sceneGizmoActive18 {
			t.Fatalf("viewport gizmo did not capture drag at %d,%d: mode=%d rest=%v ready=%v active=%v status=%s", x1, y1, transformMode18, sceneRestActive18(), studioReady(), outlinerActive18(), status)
		}
		u("SendMessageW", hwnd, 0x200, 1, l2)
		u("SendMessageW", hwnd, 0x202, 0, l2)
		refresh()
	}
	click:=func(label string, y int){
		t.Helper()
		for _,b:=range buttons {
			if b.label==label && (y<0||int(b.r.T)==y){
				clickPoint(int(b.r.L+b.r.R)/2,int(b.r.T+b.r.B)/2)
				return
			}
		}
		t.Fatalf("missing widget %q y=%d (%s)",label,y,status)
	}
	chars:=func(s string){for _,r:=range s{u("SendMessageW",hwnd,0x102,uintptr(r),0)};refresh()}
	key:=func(k uintptr){u("keybd_event",k,0,0,0);u("SendMessageW",hwnd,0x100,k,0);u("keybd_event",k,0,2,0);refresh()}
	check:=func(ok bool, what string){t.Helper();if !ok{t.Fatalf("%s: %s",what,status)}}
	// Right-side workspace tabs are direct, keyboard-orderable panel entry points.
	click("Scene",149)
	check(panel == "studio15" && studioPage == 3, "Scene panel tab opens the scene outliner")
	check(layout18.Dock.Groups[0].Active == "scene", "Scene tab selection persists in dock state")
	click("Edit",149)
	check(panel == "edit", "Edit panel tab")
	click("Gen",149)
	check(panel == "generate", "Generate panel tab")
	click("Split",112)
	check(len(layout18.Dock.Groups) == 2 && layout18.Dock.FocusedGroup == "group-2", "Split creates and focuses a second dock group")
check(dockColumns18 == 2 && len(dockVisibleGroupIDs18) == 2 && len(dockVisibleGroupWidths18) == 2 && dockVisibleGroupWidths18[0] == 250 && dockVisibleGroupWidths18[1] == 250, "two dock groups render in separate side-by-side regions")
	foundSecondContent := false
	for _, b := range buttons { if b.label == "Generate model" && int(b.r.L) >= dockRegionStartX18+dockVisibleGroupWidths18[0] { foundSecondContent = true } }
	check(foundSecondContent, "second dock region renders its own active panel controls")
	if len(dockDividerXs18) != 1 { t.Fatalf("expected one dock divider, got %v",dockDividerXs18) }
	startLeftWidth,startRightWidth := layout18.Dock.Groups[0].Width,layout18.Dock.Groups[1].Width
	dividerStart := dockDividerXs18[0]
	dl1 := uintptr(uint32(uint16(dividerStart)) | uint32(uint16(220))<<16)
	dl2 := uintptr(uint32(uint16(dividerStart+10)) | uint32(uint16(220))<<16)
	u("SendMessageW",hwnd,0x201,1,dl1)
	if !dockColumnResizeActive18 { t.Fatal("dock divider did not capture resize") }
	u("SendMessageW",hwnd,0x200,1,dl2)
	u("SendMessageW",hwnd,0x202,0,dl2)
	refresh()
	check(layout18.Dock.Groups[0].Width==startLeftWidth+10 && layout18.Dock.Groups[1].Width==startRightWidth-10, "dock divider resizes adjacent columns")
	check(!dockColumnResizeActive18 && dockDividerXs18[0]==dividerStart+10, "dock divider releases capture and redraws")
	outerWidthStart := dockRenderedRightWidth18
	outerDividerStart := dockRegionStartX18-12
	ol1 := uintptr(uint32(uint16(outerDividerStart)) | uint32(uint16(220))<<16)
	ol2 := uintptr(uint32(uint16(outerDividerStart-20)) | uint32(uint16(220))<<16)
	u("SendMessageW",hwnd,0x201,1,ol1)
	if layoutDrag18 != 1 { t.Fatalf("outer dock splitter did not capture resize: kind=%d",layoutDrag18) }
	u("SendMessageW",hwnd,0x200,1,ol2)
	u("SendMessageW",hwnd,0x202,0,ol2)
	refresh()
	check(dockRenderedRightWidth18==outerWidthStart+20, "outer dock splitter expands total dock area")
	check(layout18.Dock.Groups[0].Width+layout18.Dock.Groups[1].Width==outerWidthStart+20, "outer dock resize persists proportional group widths")
	click("Gen",149)
	check(layout18.Dock.FocusedGroup == "group-2" && panel == "generate", "second dock region tab activates its own group")
	click("Edit",149)
	check(layout18.Dock.FocusedGroup == "main" && panel == "edit", "first dock region tab remains independently selectable")
	// The first column is already focused; drag directly between the visible groups.
	dragDockTabToTab := func(sourceLabel, targetLabel string, after bool) {
		t.Helper()
		var source, target Button
		foundSource, foundTarget := false, false
		for _, b := range buttons {
			if b.label == sourceLabel && int(b.r.T) == 149 { source, foundSource = b, true }
			if b.label == targetLabel && int(b.r.T) == 149 { target, foundTarget = b, true }
		}
		if !foundSource || !foundTarget { t.Fatalf("tab reorder source/target missing: %q -> %q", sourceLabel, targetLabel) }
		x1, y1 := int(source.r.L+source.r.R)/2, int(source.r.T+source.r.B)/2
		x2 := int(target.r.L+target.r.R)/2
		if after { x2 = int(target.r.R)-2 } else { x2 = int(target.r.L)+2 }
		y2 := int(target.r.T+target.r.B)/2
		l1 := uintptr(uint32(uint16(x1)) | uint32(uint16(y1))<<16)
		l2 := uintptr(uint32(uint16(x2)) | uint32(uint16(y2))<<16)
		u("SendMessageW", hwnd, 0x201, 1, l1)
		if !panelTabDragActive18 { t.Fatal("tab reorder did not capture source") }
		u("SendMessageW", hwnd, 0x200, 1, l2)
		u("SendMessageW", hwnd, 0x202, 0, l2)
		refresh()
	}
	dragDockTabToTab("Edit", "Layers", true)
	check(layout18.Dock.Groups[0].Tabs[0] == "layers" && layout18.Dock.Groups[0].Tabs[1] == "edit", "native drag reorders tab after target")
	dragDockTabToTab("Edit", "Layers", false)
	check(layout18.Dock.Groups[0].Tabs[0] == "edit" && layout18.Dock.Groups[0].Tabs[1] == "layers", "native drag reorders tab before target and restores order")
	dragDockTabToTab("Edit","Gen",true)
	check(panelGroupContains18(layout18.Dock.Groups[0], "edit") < 0 && panelGroupContains18(layout18.Dock.Groups[1], "edit") >= 0 && layout18.Dock.FocusedGroup == "group-2", "drag moves tab into target dock group")
	dragDockTabToTab("Layers","Gen",true)
	check(panelGroupContains18(layout18.Dock.Groups[0],"layers") < 0 && panelGroupContains18(layout18.Dock.Groups[1],"layers") >= 0, "drag tab directly onto another column's tab")
	dragDockTabToTab("Layers","View",false)
	check(panelGroupContains18(layout18.Dock.Groups[0],"layers") >= 0 && panelGroupContains18(layout18.Dock.Groups[1],"layers") < 0, "drag tab directly back to the first column")
	// The destination group is focused after the drop, so its Edit tab is visible for the return drag.
	dragDockTabToTab("Edit","View",false)
	check(panelGroupContains18(layout18.Dock.Groups[0], "edit") >= 0 && panelGroupContains18(layout18.Dock.Groups[1], "edit") < 0 && layout18.Dock.FocusedGroup == "main", "drag moves tab back to original dock group")
	// Ctrl+Shift+Up/Down changes group focus without moving the active tab.
	mainActiveBefore,secondActiveBefore := layout18.Dock.Groups[0].Active,layout18.Dock.Groups[1].Active
	u("keybd_event",0x11,0,0,0)
	u("keybd_event",0x10,0,0,0)
	key(0x28)
	check(layout18.Dock.FocusedGroup=="group-2" && layout18.Dock.Groups[1].Active==secondActiveBefore, "keyboard focuses next dock group without moving its active tab")
	key(0x26)
	check(layout18.Dock.FocusedGroup=="main" && layout18.Dock.Groups[0].Active==mainActiveBefore, "keyboard focuses previous dock group without moving its active tab")
	u("keybd_event",0x10,0,2,0)
	u("keybd_event",0x11,0,2,0)
	// Ctrl+Shift+Alt+Arrow moves the active tab across adjacent dock groups.
	u("keybd_event", 0x11, 0, 0, 0)
	u("keybd_event", 0x10, 0, 0, 0)
	u("keybd_event", 0x12, 0, 0, 0)
	key(0x27)
	check(layout18.Dock.FocusedGroup == "group-2" && layout18.Dock.Groups[1].Active == "edit", "keyboard moves active panel to adjacent group")
	key(0x25)
	check(layout18.Dock.FocusedGroup == "main" && layout18.Dock.Groups[0].Active == "edit", "keyboard moves active panel back to previous group")
	u("keybd_event", 0x12, 0, 2, 0)
	u("keybd_event", 0x10, 0, 2, 0)
	u("keybd_event", 0x11, 0, 2, 0)
	click(">",112)
	check(layout18.Dock.FocusedGroup == "group-2", "Group selector focuses the secondary tab group")
	click("Move",112)
	check(len(layout18.Dock.Groups) == 1 && layout18.Dock.Groups[0].ID == "main", "Move merges the active tab back into main and removes empty group")
	// Add a third group and verify the visible two-column window follows focus.
	click("Split",112)
	check(len(layout18.Dock.Groups)==2 && layout18.Dock.FocusedGroup=="group-2","second group recreated for multi-group navigation")
	click("<",112)
	click("Split",112)
	check(len(layout18.Dock.Groups)==3 && layout18.Dock.FocusedGroup=="group-3","third group created")
	click("<",112)
	check(layout18.Dock.FocusedGroup=="group-2" && len(dockVisibleGroupIDs18)==2 && dockVisibleGroupIDs18[0]=="main" && dockVisibleGroupIDs18[1]=="group-2","previous navigation keeps focused middle group visible beside main")
	click("<",112)
	check(layout18.Dock.FocusedGroup=="main" && dockVisibleGroupIDs18[0]=="main" && dockVisibleGroupIDs18[1]=="group-2","previous navigation scrolls visible window to groups one and two")
	click(">",112)
	check(layout18.Dock.FocusedGroup=="group-2" && dockVisibleGroupIDs18[0]=="main" && dockVisibleGroupIDs18[1]=="group-2","next navigation restores middle group window")
	click(">",112)
	check(layout18.Dock.FocusedGroup=="group-3" && dockVisibleGroupIDs18[0]=="group-2" && dockVisibleGroupIDs18[1]=="group-3","next navigation scrolls visible window to groups two and three")
	click("<",112)
	click("<",112)
	layout18.Dock = DefaultPanelDockState18()
	saveDockPreferences18()
	activatePanelTab18("generate")
	refresh()
	click("Float",112)
	firstFloat:=floatingInspectorByGroup18("floating-generate")
	check(firstFloat!=nil,"Float opens a native inspector window")
	check(DockedPanelGroupCount18(layout18.Dock)==1 && DetachedPanelGroupCount18(layout18.Dock)==1,"floating panel is excluded from dock columns")
	check(firstFloat!=nil&&len(firstFloat.Buttons)>0,"floating inspector renders independent controls")
	if firstFloat!=nil {
		dockButton:=Button{}
		found:=false
		for _,b:=range firstFloat.Buttons{if b.label=="Dock"{dockButton=b;found=true}}
		check(found,"floating inspector exposes a Dock action")
		if found {
			fx,fy:=int(dockButton.r.L+dockButton.r.R)/2,int(dockButton.r.T+dockButton.r.B)/2
			fl:=uintptr(uint32(uint16(fx))|uint32(uint16(fy))<<16)
			u("SendMessageW",firstFloat.HWND,0x201,1,fl)
		}
	}
	check(floatingInspectorByGroup18("floating-generate")==nil && DockedPanelGroupCount18(layout18.Dock)==2,"Dock action reattaches floating inspector")
	savedDock,err:=DetachPanelTab18(DefaultPanelDockState18(),"scene","saved-floating-scene")
	if err!=nil { t.Fatal(err) }
	savedDock,err=DetachPanelTab18(savedDock,"edit","saved-floating-edit")
	if err!=nil { t.Fatal(err) }
	layout18.Dock=savedDock
	saveDockPreferences18()
	restoreFloatingInspector18()
	check(floatingInspectorByGroup18("saved-floating-scene")!=nil && floatingInspectorByGroup18("saved-floating-edit")!=nil,"startup restores multiple saved floating inspectors")
	check(len(floatingInspectors18)==2 && DetachedPanelGroupCount18(layout18.Dock)==2,"each restored window owns independent context")
	for _,window:=range append([]*FloatingInspector18(nil),floatingInspectors18...){u("DestroyWindow",window.HWND)}
	check(len(floatingInspectors18)==0 && DetachedPanelGroupCount18(layout18.Dock)==2,"app shutdown preserves multiple detached preferences")
	restoreFloatingInspector18()
	check(len(floatingInspectors18)==2,"multiple floating inspectors restore after window recreation")
	if window:=floatingInspectorByGroup18("saved-floating-scene");window!=nil{u("SendMessageW",window.HWND,0x10,0,0)}
	check(floatingInspectorByGroup18("saved-floating-scene")==nil && floatingInspectorByGroup18("saved-floating-edit")!=nil,"closing one floating window leaves the other open")
	if window:=floatingInspectorByGroup18("saved-floating-edit");window!=nil{u("SendMessageW",window.HWND,0x10,0,0)}
	check(len(floatingInspectors18)==0 && DockedPanelGroupCount18(layout18.Dock)==3,"all restored floating panels can be re-docked independently")
	// Reset the dock fixture: the restored groups intentionally changed tab ownership.
	layout18.Dock=DefaultPanelDockState18()
	saveDockPreferences18()
	activatePanelTab18("generate")
	refresh()
	click("Float",112)
	check(floatingInspectorByGroup18("floating-generate")!=nil,"first simultaneous floating inspector opens")
	click("Float",112)
	check(floatingInspectorByGroup18("floating-edit")!=nil && len(floatingInspectors18)==2,"second floating inspector opens with isolated context")
	if window:=floatingInspectorByGroup18("floating-generate");window!=nil{u("SendMessageW",window.HWND,0x10,0,0)}
	check(floatingInspectorByGroup18("floating-generate")==nil && floatingInspectorByGroup18("floating-edit")!=nil,"closing one float does not close the other")
	if window:=floatingInspectorByGroup18("floating-edit");window!=nil{
		dockButton:=Button{}
		found:=false
		for _,b:=range window.Buttons{if b.label=="Dock"{dockButton=b;found=true}}
		if found {
			fx,fy:=int(dockButton.r.L+dockButton.r.R)/2,int(dockButton.r.T+dockButton.r.B)/2
			fl:=uintptr(uint32(uint16(fx))|uint32(uint16(fy))<<16)
			u("SendMessageW",window.HWND,0x201,1,fl)
		}
	}
	check(len(floatingInspectors18)==0 && DockedPanelGroupCount18(layout18.Dock)==6,"second float docks independently and restores every panel")

	layout18.Dock = DefaultPanelDockState18()
	saveDockPreferences18()
	activatePanelTab18("generate")
	refresh()
	// Ctrl+Shift+Arrow traverses inspector tabs and wraps at both ends.
	u("keybd_event", 0x11, 0, 0, 0)
	u("keybd_event", 0x10, 0, 0, 0)
	key(0x27)
	check(panel == "edit" && focusedPanelTab18 == PanelTabIndex18("edit"), "keyboard next inspector tab")
	check(layout18.Dock.Groups[0].Active == "edit", "keyboard selection updates persisted dock state")
	key(0x25)
	check(panel == "generate" && focusedPanelTab18 == PanelTabIndex18("generate"), "keyboard previous inspector tab")
	u("keybd_event", 0x10, 0, 2, 0)
	// Ctrl+Alt+Arrow traverses the main workspace strip independently.
	u("keybd_event", 0x12, 0, 0, 0)
	key(0x27)
	check(ActiveWorkspace18(panel, toolMode, modelPage, preciseTab) == 1, "keyboard next workspace")
	u("keybd_event", 0x12, 0, 2, 0)
	u("keybd_event", 0x11, 0, 2, 0)
	// Exercise left, right and top splitters through the actual HWND mouse path.
	layout18 = DefaultLayout18()
	refresh()
	var client rect
	u("GetClientRect", hwnd, ptr(&client))
	clientW, clientH := int(client.R), int(client.B)
	splitterDrag(layout18.LeftWidth, clientH/2, layout18.LeftWidth+24, clientH/2)
	check(layout18.LeftWidth == 229, "left panel splitter persists width")
	splitterDrag(clientW-layout18.RightWidth, clientH/2, clientW-layout18.RightWidth-20, clientH/2)
	check(layout18.RightWidth == 290, "right panel splitter persists width")
	splitterDrag(layout18.LeftWidth+100, layout18.TopHeight, layout18.LeftWidth+100, layout18.TopHeight+20)
	check(layout18.TopHeight == 178, "top shelf splitter persists height")
	toggleLayout18(3)
	refresh()
	check(reflect.DeepEqual(layout18, DefaultLayout18()), "layout reset restores defaults")
	click("Animate",53)
	click("Scene",184)
	check(outlinerActive18(),"scene page")
	click("Search (Ctrl+F)",247)
	chars("Second")
	key(0x28) // filtered list remains selected
	chars("\r")
	check(outlinerQuery18=="Second"&&studioObject==1,"search and selection")
	click("Clear",247)
	click("Rename",474)
	for i:=0;i<len("Second");i++{chars("\b")}
	chars("Studio B\r")
	check(studio.Objects[1].Name=="Studio B","rename")
	click("Hide / Show",444)
	check(studio.Objects[1].Hidden,"hide")
	click("Hidden",278)
	check(studioObject==1,"hidden filter")
	click("Show all",414)
	click("All",278)
	click("2  Studio B",332)
	click("Isolate",444)
	check(studio.Objects[0].Hidden&&!studio.Objects[1].Hidden,"isolate")
	click("Show all",414)
	key('G')
	check(outlinerActive18()&&transformPage18&&transformMode18==0,"G must stay in scene")
	click("+",557)
	changed:=ObjectTransformAt18(studio,1)
	check(math.Abs(changed.Move.X-.1)<1e-9,"axis transform")
	click("Undo 1",645)
	check(ObjectTransformAt18(studio,1).Move.X==0,"undo")
	click("Redo 1",645)
	check(ObjectTransformAt18(studio,1)==changed,"redo")
	// Frame the selected shell before dragging its on-screen transform handles.
	outlinerFrame18()
	refresh()
	// Exercise the actual production mouse-message path for all three gizmo modes.
	for mode := 0; mode <= 2; mode++ {
		transformMode18 = mode
		refresh()
		geom, e := SceneGizmoGeometry18(mesh, studio, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), studioObject, mode, false)
		if e != nil { t.Fatal("scene gizmo geometry", mode, e) }
		axis := 0
		if !geom.Visible[axis] { axis = 1 }
		var sx, sy, ex, ey float64
		if mode == 1 {
			ring := geom.Rings[axis]
			sx, sy = (ring[7].X+ring[8].X)/2, (ring[7].Y+ring[8].Y)/2
			ex, ey = ring[12].X, ring[12].Y
		} else {
			sx = geom.Origin.X + (geom.Ends[axis].X-geom.Origin.X)*.7
			sy = geom.Origin.Y + (geom.Ends[axis].Y-geom.Origin.Y)*.7
			ex = sx + (geom.Ends[axis].X-geom.Origin.X)*.35
			ey = sy + (geom.Ends[axis].Y-geom.Origin.Y)*.35
		}
		beforeDrag := ObjectTransformAt18(studio, studioObject)
		hitAxis, hit := SceneGizmoHit18(geom, mode, sx, sy)
		if !hit { t.Fatalf("test cursor misses mode %d gizmo axis %d at %.1f,%.1f", mode, axis, sx, sy) }
		t.Logf("Native gizmo drag mode=%d selected-axis=%d hit-axis=%d", mode, axis, hitAxis)
		direct, directErr := BeginSceneGizmoDrag18(mesh, studio, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), studioObject, mode, sx, sy, false)
		if directErr != nil { t.Fatalf("direct gizmo begin mode=%d axis=%d: %v", mode, axis, directErr) }
		_ = direct
		dragPoint(int(viewport.L)+int(sx), int(viewport.T)+int(sy), int(viewport.L)+int(ex), int(viewport.T)+int(ey))
		afterDrag := ObjectTransformAt18(studio, studioObject)
		check(afterDrag != beforeDrag, fmt.Sprintf("native gizmo mode %d changed transform", mode))
		n, _ := transformHistory18.Counts()
		check(n == 2, fmt.Sprintf("native gizmo mode %d commits one undo entry", mode))
		sceneHistoryStep18(false)
		refresh()
		check(ObjectTransformAt18(studio, studioObject) == beforeDrag, fmt.Sprintf("native gizmo mode %d undo restores prior state", mode))
	}
	// Escape cancels a live drag without committing or leaving a partial transform.
	transformMode18 = 0
	refresh()
	cancelGeom, e := SceneGizmoGeometry18(mesh, studio, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), studioObject, 0, false)
	if e != nil { t.Fatal(e) }
	cancelAxis := 0
	if !cancelGeom.Visible[cancelAxis] { cancelAxis = 1 }
	csx := cancelGeom.Origin.X + (cancelGeom.Ends[cancelAxis].X-cancelGeom.Origin.X)*.7
	csy := cancelGeom.Origin.Y + (cancelGeom.Ends[cancelAxis].Y-cancelGeom.Origin.Y)*.7
	cbefore := ObjectTransformAt18(studio, studioObject)
	cl := uintptr(uint32(uint16(int(viewport.L)+int(csx))) | uint32(uint16(int(viewport.T)+int(csy)))<<16)
	u("SendMessageW", hwnd, 0x201, 1, cl)
	u("SendMessageW", hwnd, 0x200, 1, cl+uintptr(12))
	u("SendMessageW", hwnd, 0x100, 0x1b, 0)
	refresh()
	check(!sceneGizmoActive18 && ObjectTransformAt18(studio, studioObject) == cbefore, "Escape cancels the active gizmo transaction")
	click("View: Scene",414)
	click("+",557)
	check(sceneRest18&&ObjectTransformAt18(studio,1)==changed,"rest blocks mutation")
	click("Undo 1",645)
	check(ObjectTransformAt18(studio,1)==changed,"rest blocks undo")
	click("View: Rest",414)
	key('F')
	check(strings.Contains(status,"framed"),"frame shortcut")
	// Select first from list, then pick framed transformed second shell.
	click("1  First",306)
	clickPoint(int(viewport.L+viewport.R)/2,int(viewport.T+viewport.B)/2)
	check(studioObject==1,"transformed viewport picking")
	key('R')
	check(transformMode18==1&&outlinerActive18(),"R shortcut")
	key('S')
	check(transformMode18==2&&outlinerActive18(),"S shortcut")
	click("More",184)
	click("Paint",340)
	clickPoint(int(viewport.L+viewport.R)/2,int(viewport.T+viewport.B)/2)
	hit:=false
	for i,on:=range studio.Regions[0].Mask{if i>=12&&on{hit=true}}
	check(hit,"transformed region painting")
	check(reflect.DeepEqual(mesh,p.Mesh),"rest geometry, UV and texture unchanged")
	// Use the same save implementation as the Save widget, without the modal
	// file chooser. Reopening resets session-only history and rest display.
	path:=filepath.Join(t.TempDir(),"widget.pf3d")
	expected:=Project{mesh,refs,camera,resolution,studio}
	if e:=SaveProject18(path,expected);e!=nil{t.Fatal(e)}
	reopened,e:=ReadProject17(path)
	if e!=nil||!reflect.DeepEqual(expected,reopened){t.Fatal("widget state persistence",e)}
	applyProject17(reopened)
	n,r:=transformHistory18.Counts()
	check(n==0&&r==0&&!sceneRest18,"session-only state reset")
	check(reflect.DeepEqual(studio,reopened.Studio),"scene restored")
	t.Log("Native scene widgets: search, rename, visibility, isolate, move, undo/redo, rest guard, frame, viewport pick, region paint, save/reopen passed")

	// The quick workflow must expose explanations, named colors and the new
	// keychain part through the real HWND and production button handlers.
	click("Generate", 53)
	check(engineMode == "project", "recommended shape + photo method is the default")
	for _, key := range []string{"project", "shape", "trellis", "color", "local"} {
		label := GenerationMethodInfo18(key).Label
		found := false
		for _, b := range buttons {
			if b.label == label {
				found = true
				break
			}
		}
		check(found, "visible generation method card: "+key)
	}
	shapeMethod := GenerationMethodInfo18("shape")
	click(shapeMethod.Label, 236)
	check(engineMode == "shape", "visible generation method card selection")
	click("More tools", 123)
	check(advancedShelf18, "advanced tools toggle")
	click("Basic", 123)
	check(!advancedShelf18, "basic tools toggle")
	click("Paint", 53)
	check(toolMode == "paint", "paint workspace")
	click("Yellow", 225)
	check(paintIndex == 1, "named color swatch")
	geometryBefore := append([]Vec(nil), mesh.V...)
	faceCountBefore := len(mesh.F)
	click("Fill whole model", 386)
	check(len(mesh.F) == faceCountBefore && reflect.DeepEqual(mesh.V, geometryBefore), "fill color preserves geometry")
	for _, f := range mesh.F {
		check(f.Color == palette[1], "selected color applied to base faces")
	}
	click("Model", 53)
	click("Add", 185)
	click("Keychain ring (vertical loop)", 437)
	beforeRing := len(mesh.F)
	camera = Camera{Yaw: 25, Pitch: 18, Zoom: 1}
	viewW, viewH := int(viewport.R-viewport.L), int(viewport.B-viewport.T)
	placedOnSurface := false
	for _, face := range mesh.F {
		screen := project(faceCenter(mesh, face), camera, viewW, viewH)
		if _, _, ok := PickFace(mesh, camera, viewW, viewH, screen.X, screen.Y); ok {
			modelClick(int(viewport.L)+int(screen.X), int(viewport.T)+int(screen.Y))
			placedOnSurface = true
			break
		}
	}
	check(placedOnSurface, "visible surface found for keychain placement")
	check(len(mesh.F) > beforeRing, "keychain ring added to model")
	check(InspectMesh(mesh) == (MeshHealth{}), "added keychain loop is closed and manifold")
	t.Log("Native quick tools: method explanations, basic/advanced shelf, named color fill and keychain placement passed")
	runtime.KeepAlive(name)
}
