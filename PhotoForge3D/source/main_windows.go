//go:build windows

package main

import (
	"fmt"
	"image"
	"image/color"
	"math"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

var user = syscall.NewLazyDLL("user32.dll")
var gdi = syscall.NewLazyDLL("gdi32.dll")
var kernel = syscall.NewLazyDLL("kernel32.dll")
var dlg = syscall.NewLazyDLL("comdlg32.dll")

func u(n string, a ...uintptr) uintptr { r, _, _ := user.NewProc(n).Call(a...); return r }
func g(n string, a ...uintptr) uintptr { r, _, _ := gdi.NewProc(n).Call(a...); return r }
func ptr[T any](p *T) uintptr          { return uintptr(unsafe.Pointer(p)) }
func wide(s string) *uint16            { p, _ := syscall.UTF16PtrFromString(s); return p }
func str(s string) uintptr             { return ptr(wide(s)) }
func rgb(c uint32) uintptr             { return uintptr((c&255)<<16 | (c & 0xff00) | (c >> 16 & 255)) }
func i32(v int) uintptr                { return uintptr(int32(v)) }

type rect struct{ L, T, R, B int32 }
type pt struct{ X, Y int32 }
type msg struct {
	H       uintptr
	Message uint32
	W, L    uintptr
	Time    uint32
	P       pt
	Private uint32
}
type paint struct {
	DC           uintptr
	Erase        int32
	R            rect
	Restore, Inc int32
	Reserved     [32]byte
}
type wndclass struct {
	Size, Style                                                uint32
	Proc                                                       uintptr
	ClsExtra, WndExtra                                         int32
	Instance, Icon, Cursor, Background, Menu, Class, SmallIcon uintptr
}
type bmi struct {
	Size                   uint32
	W, H                   int32
	Planes, Bits           uint16
	Compression, ImageSize uint32
	XP, YP                 int32
	Used, Important        uint32
}
type openfile struct {
	Size                                     uint32
	Owner, Instance, Filter, CustomFilter    uintptr
	MaxCustom, FilterIndex                   uint32
	File                                     uintptr
	MaxFile                                  uint32
	FileTitle                                uintptr
	MaxFileTitle                             uint32
	InitialDir, Title                        uintptr
	Flags                                    uint32
	FileOffset, FileExtension                uint16
	DefExt, Custom, Hook, Template, Reserved uintptr
	Reserved2, FlagsEx                       uint32
}
type Button struct {
	r      rect
	label  string
	fn     func()
	active bool
}

var buttons []Button
var hwnd uintptr
var mainHWND18 uintptr
type FloatingInspector18 struct { HWND uintptr; GroupID string; Buttons []Button }
var floatingInspectors18 []*FloatingInspector18
var floatingClassRegistered18 bool
var mesh Mesh
var refs []Ref
var camera = Camera{Yaw: 25, Pitch: 18, Zoom: 1}
var status = "Ready. AI setup runs automatically on first Generate or Import."
var engineMode = "project"
var advancedShelf18 bool
var layerIndex = 0
var layerMode = "move"
var materialRestore bool
var materialBrush bool
var layerDrag bool
var layerDirty = true
var layerPreview Mesh
var layerStatus string

func displayMesh() Mesh {
	if len(mesh.Layers) == 0 && mesh.Surface == nil {
		return mesh
	}
	if layerDirty {
		m, st, e := ComposeLayers(mesh)
		layerPreview = m
		layerDirty = false
		if e != nil {
			layerStatus = e.Error()
			layerPreview = mesh
		} else {
			layerStatus = fmt.Sprintf("Seen %d | Est. %d | Gray %d", st.Observed, st.Estimated, st.Uncolored)
		}
	}
	return layerPreview
}
func activeLayer() *PhotoLayer {
	if layerIndex < 0 || layerIndex >= len(mesh.Layers) {
		return nil
	}
	return &mesh.Layers[layerIndex]
}
func modifyLayer(fn func(*PhotoLayer)) {
	if busy || activeLayer() == nil {
		return
	}
	saveUndo()
	fn(activeLayer())
	photo = true
	wire = false
	invalidate()
}
func addLayer() {
	if busy || len(mesh.F) == 0 || len(refs) == 0 {
		setStatus("Add a photo and generate a mesh first")
		return
	}
	if len(mesh.Layers) >= 16 {
		setStatus("Maximum 16 layers")
		return
	}
	i := refSelected
	if i < 0 || i >= len(refs) {
		i = 0
	}
	r := refs[i]
	if rr, e := LoadRef(r.Source, r.Angle); e == nil {
		r = rr
	}
	l, e := NewPhotoLayer(r)
	if e != nil {
		setStatus(e.Error())
		return
	}
	saveUndo()
	mesh.Layers = append(mesh.Layers, l)
	layerIndex = len(mesh.Layers) - 1
	photo = true
	wire = false
	panel = "layers"
	setStatus("Photo layer added; base mesh unchanged")
}
func bakeLayers() {
	if busy || len(mesh.Layers) == 0 {
		return
	}
	if u("MessageBoxW", hwnd, str("Bake visible photo and 3D material layers into the mesh material? Undo can restore layers."), str("Bake layers"), 0x24) != 6 {
		return
	}
	out, _, e := ComposeLayers(mesh)
	if e != nil {
		setStatus(e.Error())
		return
	}
	saveUndo()
	mesh = out
	layerIndex = 0
	setStatus("Layers baked. Undo restores editable layers.")
}
func layerEditAt(x, y int) {
	l := activeLayer()
	if l == nil || busy {
		return
	}
	center, ok := PickSurface(mesh, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if !ok {
		return
	}
	if l.eraseAt(mesh, center, math.Min(.25, brushRadius*.25), layerMode == "restore") {
		layerDirty = true
		invalidate()
	}
}

var toolMode = "object"
var brush = "inflate"
var brushRadius = .18
var brushStrength = .035
var palette = []RGB{{220, 45, 45}, {248, 190, 35}, {40, 130, 68}, {40, 95, 205}, {25, 27, 31}, {240, 240, 235}, {177, 116, 72}, {232, 145, 132}}
var paintIndex = 0
var redo []Mesh
var panel = "generate"
var strokeActive bool
var dragMode = "orbit"
var transformDrag bool
var angleIndex = 0
var custom = Angle{"Custom", 15, 0}
var resolution = 96
var spinning bool
var aiUpdates = make(chan string, 16)
var refSelected = -1
var selected = -1
var edit, wire bool
var photo = false
var undo []Mesh
var viewport rect
var dragging, pan bool
var lastX, lastY int
var moved bool
var panelTabDragActive18 bool
var panelTabDragMoved18 bool
var panelTabDragKey18 string
var panelTabDragSource18 string
var panelTabDragStartX18, panelTabDragStartY18 int
var dockRegionStartX18, dockColumns18, dockRenderedRightWidth18 = 0, 1, 0
var dockVisibleGroupIDs18 []string
var dockVisibleGroupWidths18, dockDividerXs18 []int
var dockColumnResizeActive18 bool
var dockColumnResizeStartX18, dockColumnResizeLeftStart18, dockColumnResizeRightStart18 int
var dockColumnResizeLeftID18, dockColumnResizeRightID18 string
var busy bool
var font, smallFont uintptr
var windowW, windowH int
var results = make(chan genResult, 1)

type genResult struct {
	m              Mesh
	e              error
	note           string
	preserveStudio bool
}

func focusDockRegionAt18(x, y int) {
	if len(dockVisibleGroupWidths18) == 0 || y < 139 || x < dockRegionStartX18 { return }
	offset, index := 0, -1
	for i, width := range dockVisibleGroupWidths18 {
		if x >= dockRegionStartX18+offset && x < dockRegionStartX18+offset+width { index = i; break }
		offset += width
	}
	if index < 0 || index >= len(dockVisibleGroupIDs18) { return }
	id := dockVisibleGroupIDs18[index]
	// The Studio workspace owns its focused column's interior controls; only
	// crossing into another dock column should change focus while Studio is open.
	if panel == "studio15" && id == layout18.Dock.FocusedGroup && y >= 182 { return }
	if layout18.Dock.FocusedGroup != id { focusDockGroup18(id) }
}

func dockGroupIndexByID18(id string) int {
	return panelGroupIndex18(layout18.Dock,id)
}

func beginDockColumnResize18(x,y int) bool {
	if y < 139 || y > windowH-30 { return false }
	for i, divider := range dockDividerXs18 {
		delta := x-divider
		if delta < 0 { delta = -delta }
		if delta > 5 || i+1 >= len(dockVisibleGroupIDs18) { continue }
		leftIndex := dockGroupIndexByID18(dockVisibleGroupIDs18[i])
		rightIndex := dockGroupIndexByID18(dockVisibleGroupIDs18[i+1])
		if leftIndex < 0 || rightIndex < 0 { return false }
		dockColumnResizeActive18 = true
		dockColumnResizeStartX18 = x
		dockColumnResizeLeftStart18 = dockVisibleGroupWidths18[i]
		dockColumnResizeRightStart18 = dockVisibleGroupWidths18[i+1]
		dockColumnResizeLeftID18 = layout18.Dock.Groups[leftIndex].ID
		dockColumnResizeRightID18 = layout18.Dock.Groups[rightIndex].ID
		u("SetCapture",hwnd)
		return true
	}
	return false
}

func updateDockColumnResize18(x int) {
	if !dockColumnResizeActive18 { return }
	total := dockColumnResizeLeftStart18+dockColumnResizeRightStart18
	left := max(240,min(400,dockColumnResizeLeftStart18+x-dockColumnResizeStartX18))
	right := total-left
	if right < 240 { right=240; left=total-right }
	if right > 400 { right=400; left=total-right }
	li,ri := dockGroupIndexByID18(dockColumnResizeLeftID18),dockGroupIndexByID18(dockColumnResizeRightID18)
	if li<0||ri<0 { return }
	layout18.Dock.Groups[li].Width=left
	layout18.Dock.Groups[ri].Width=right
	for i,id := range dockVisibleGroupIDs18 {
		if id==dockColumnResizeLeftID18 { dockVisibleGroupWidths18[i]=left }
		if id==dockColumnResizeRightID18 { dockVisibleGroupWidths18[i]=right }
	}
	offset:=0
	for i:=0;i<len(dockDividerXs18);i++ {
		offset+=dockVisibleGroupWidths18[i]
		dockDividerXs18[i]=dockRegionStartX18+offset
	}
	invalidate()
}

func finishDockColumnResize18(commit bool) {
	if !dockColumnResizeActive18 { return }
	dockColumnResizeActive18=false
	u("ReleaseCapture")
	if !commit {
		li,ri:=dockGroupIndexByID18(dockColumnResizeLeftID18),dockGroupIndexByID18(dockColumnResizeRightID18)
		if li>=0 { layout18.Dock.Groups[li].Width=dockColumnResizeLeftStart18 }
		if ri>=0 { layout18.Dock.Groups[ri].Width=dockColumnResizeRightStart18 }
	} else {
		saveDockPreferences18()
		setStatus("Dock column widths saved")
	}
	dockColumnResizeLeftID18,dockColumnResizeRightID18="", ""
	invalidate()
}

func beginPanelTabDrag18(x, y int) bool {
	if panelTabDragActive18 { return false }
	sourceID := dockGroupIDAtX18(x)
	groupIndex := panelGroupIndex18(layout18.Dock, sourceID)
	if groupIndex < 0 { return false }
	labels := map[string]string{"Gen":"generate", "Edit":"edit", "Layers":"layers", "Model":"model", "View":"view", "Scene":"scene"}
	for _, b := range buttons {
		if int(b.r.T) != 149 || !in(b.r, x, y) { continue }
		key := labels[b.label]
		if key == "" || panelGroupContains18(layout18.Dock.Groups[groupIndex], key) < 0 { return false }
		panelTabDragActive18 = true
		panelTabDragMoved18 = false
		panelTabDragKey18 = key
		panelTabDragSource18 = layout18.Dock.Groups[groupIndex].ID
		panelTabDragStartX18, panelTabDragStartY18 = x, y
		u("SetCapture", hwnd)
		return true
	}
	return false
}

func panelTabDropGroup18(x, y int) string {
	if y < 112 || y > 134 { return "" }
	for i, group := range layout18.Dock.Groups {
		label := string(rune('1' + i))
		for _, b := range buttons {
			if b.label == label && int(b.r.T) == 112 && in(b.r, x, y) { return group.ID }
		}
	}
	return ""
}

func dockGroupIDAtX18(x int) string {
	offset := 0
	for i, width := range dockVisibleGroupWidths18 {
		if i < len(dockVisibleGroupIDs18) && x >= dockRegionStartX18+offset && x < dockRegionStartX18+offset+width {
			return dockVisibleGroupIDs18[i]
		}
		offset += width
	}
	return ""
}

func panelTabDropPosition18(x, y int, draggedKey string) (string, int) {
	if y < 149 || y > 176 { return "", -1 }
	targetID := dockGroupIDAtX18(x)
	targetIndex := panelGroupIndex18(layout18.Dock,targetID)
	if targetIndex < 0 { return "", -1 }
	group := layout18.Dock.Groups[targetIndex]
	labels := map[string]string{"Gen":"generate", "Edit":"edit", "Layers":"layers", "Model":"model", "View":"view", "Scene":"scene"}
	for _, b := range buttons {
		if int(b.r.T) != 149 || !in(b.r, x, y) { continue }
		targetKey := labels[b.label]
		if targetKey == "" { return "", -1 }
		at := panelGroupContains18(group,targetKey)
		if at < 0 { return "", -1 }
		if x >= int(b.r.L+b.r.R)/2 { at++ }
		// MovePanelTab18 receives the insertion index after source removal.
		sourceAt := panelGroupContains18(group,draggedKey)
		if sourceAt >= 0 && sourceAt < at { at-- }
		return group.ID,at
	}
	return "", -1
}

func finishPanelTabDrag18(x, y int) {
	if !panelTabDragActive18 { return }
	key, source, moved := panelTabDragKey18, panelTabDragSource18, panelTabDragMoved18
	panelTabDragActive18 = false
	panelTabDragMoved18 = false
	panelTabDragKey18 = ""
	panelTabDragSource18 = ""
	u("ReleaseCapture")
	if !moved {
		if next, err := ActivatePanelTabInGroup18(layout18.Dock, source, key); err == nil {
			layout18.Dock = next
			saveDockPreferences18()
			activatePanelTab18(key)
		}
		return
	}
	target := panelTabDropGroup18(x, y)
	position := -1
	if target == "" {
		target, position = panelTabDropPosition18(x, y, key)
	}
	if target == "" {
		setStatus("Drop the tab onto another group or a tab position")
		return
	}
	next, err := MovePanelTab18(layout18.Dock, key, target, position)
	if err != nil {
		setStatus(err.Error())
		return
	}
	layout18.Dock = next
	saveDockPreferences18()
	activatePanelTab18(key)
	if source == target {
		setStatus("Reordered " + key + " panel tab")
	} else {
		setStatus("Moved " + key + " panel to group " + target)
	}
}

func floatingInspectorByHWND18(h uintptr) *FloatingInspector18 {
	for _,window:=range floatingInspectors18{if window.HWND==h{return window}}
	return nil
}
func floatingInspectorByGroup18(groupID string) *FloatingInspector18 {
	for _,window:=range floatingInspectors18{if window.GroupID==groupID{return window}}
	return nil
}
func removeFloatingInspector18(h uintptr) {
	for i,window:=range floatingInspectors18{
		if window.HWND==h{
			floatingInspectors18=append(floatingInspectors18[:i],floatingInspectors18[i+1:]...)
			return
		}
	}
}
func invalidate() {
	if mainHWND18 != 0 { u("InvalidateRect", mainHWND18, 0, 0) } else if hwnd != 0 { u("InvalidateRect", hwnd, 0, 0) }
	for _,window:=range floatingInspectors18{if window.HWND!=0{u("InvalidateRect",window.HWND,0,0)}}
}
func setStatus(s string) { status = s; invalidate() }
func saveUndo() {
	transformHistory18.Clear()
	clearPrecision()
	modPreview = nil
	layerDirty = true
	redo = nil
	undo = append(undo, mesh.Clone())
	if len(undo) > 8 {
		undo = undo[1:]
	}
}
func undoMesh() {
	clearPrecision()
	modPreview = nil
	if busy {
		return
	}
	if len(undo) > 0 {
		transformHistory18.Clear()
		redo = append(redo, mesh.Clone())
		mesh = undo[len(undo)-1]
		modelFace = -1
		layerDirty = true
		layerIndex = min(layerIndex, max(0, len(mesh.Layers)-1))
		undo = undo[:len(undo)-1]
		selected = -1
		photo = hasColor(mesh)
		setStatus("Undo complete")
	}
}
func redoMesh() {
	clearPrecision()
	modPreview = nil
	if busy {
		return
	}
	if len(redo) > 0 {
		transformHistory18.Clear()
		undo = append(undo, mesh.Clone())
		mesh = redo[len(redo)-1]
		modelFace = -1
		layerDirty = true
		layerIndex = min(layerIndex, max(0, len(mesh.Layers)-1))
		redo = redo[:len(redo)-1]
		selected = -1
		photo = hasColor(mesh)
		setStatus("Redo complete")
	}
}
func setTool(t string) {
	dragMode = "orbit"
	toolMode = t
	edit = t == "edit"
	selected = -1
	if t == "paint" {
		photo = true
		wire = false
	}
	invalidate()
}
func projectionRefs() []Ref {
	out := []Ref{}
	for _, r := range refs {
		if rr, e := LoadRef(r.Source, r.Angle); e == nil {
			out = append(out, rr)
		} else {
			out = append(out, r)
		}
	}
	return out
}
func recolor() {
	if busy || len(mesh.F) == 0 || len(refs) == 0 {
		setStatus("Add a photo and generate a mesh first")
		return
	}
	rr := projectionRefs()
	ls := []PhotoLayer{}
	for _, r := range rr {
		l, e := NewPhotoLayer(r)
		if e == nil && len(ls) < 16 {
			ls = append(ls, l)
		}
	}
	if len(ls) == 0 {
		setStatus("No usable photo layers")
		return
	}
	if len(mesh.Layers) > 0 && u("MessageBoxW", hwnd, str("Replace existing editable photo layers with new reference layers?"), str("Rebuild layers"), 0x24) != 6 {
		return
	}
	saveUndo()
	mesh.Layers = ls
	mesh.EstimateMissing = false
	layerIndex = 0
	photo = true
	wire = false
	panel = "layers"
	setStatus("Correction layers created. Hidden surfaces unchanged.")
}
func choose(save bool, filter, ext, title string) (string, error) {
	b := make([]uint16, 32768)

	raw := []uint16{}
	for _, r := range strings.ReplaceAll(filter, "|", "\x00") {
		raw = append(raw, uint16(r))
	}
	raw = append(raw, 0, 0)
	titlePtr, extPtr := wide(title), wide(ext)
	of := openfile{Size: uint32(unsafe.Sizeof(openfile{})), Owner: hwnd, Filter: ptr(&raw[0]), FilterIndex: 1, File: ptr(&b[0]), MaxFile: uint32(len(b)), Title: ptr(titlePtr), Flags: 0x80000 | 0x4 | 0x8, DefExt: ptr(extPtr)}
	name := "GetOpenFileNameW"
	if save {
		name = "GetSaveFileNameW"
		of.Flags |= 2
	} else {
		of.Flags |= 0x1000
	}
	r, _, _ := dlg.NewProc(name).Call(ptr(&of))
	runtime.KeepAlive(titlePtr)
	runtime.KeepAlive(extPtr)
	runtime.KeepAlive(raw)
	runtime.KeepAlive(b)
	if r == 0 {
		return "", nil
	}
	p := syscall.UTF16ToString(b)
	if save && filepath.Ext(p) == "" {
		exts := []string{".glb", ".obj", ".stl"}
		if ext == "glb" && of.FilterIndex >= 1 && of.FilterIndex <= 3 {
			p += exts[of.FilterIndex-1]
		} else {
			p += "." + ext
		}
	}
	return p, nil
}
func chosenAngle() Angle {
	if angleIndex == len(angles) {
		return custom
	}
	return angles[angleIndex]
}
func addRef() {
	if len(refs) >= 8 {
		setStatus("Up to eight references supported. Remove one first.")
		return
	}
	p, _ := choose(false, "Images (*.png;*.jpg;*.jpeg)|*.png;*.jpg;*.jpeg|All files|*.*", "png", "Add photo reference")
	if p == "" {
		return
	}
	r, e := loadAIRef(p, chosenAngle())
	if e != nil {
		setStatus(e.Error())
		return
	}
	refs = append(refs, r)
	refSelected = len(refs) - 1
	setStatus("Added " + r.Name + " / " + r.Angle.Name)
}
func generate() {
	if busy {
		return
	}
	if len(refs) == 0 {
		setStatus("Add at least one reference first.")
		return
	}
	idx := refSelected
	if idx < 0 || idx >= len(refs) {
		idx = 0
	}
	r := refs[idx]
	if engineMode != "local" {
		if u("MessageBoxW", hwnd, str("Send the selected photo to the selected public AI service on Hugging Face? AI material generation creates a NEW mesh; save the current model first. Internet and demo quota required. For private/local use, choose Local preview or import a mesh."), str("Remote generation"), 0x24) != 6 {
			return
		}
	}
	startJob(r.Source, engineMode)
}
func importModel() {
	if busy {
		return
	}
	p, _ := choose(false, "3D mesh (*.glb;*.obj;*.stl;*.ply)|*.glb;*.obj;*.stl;*.ply", "glb", "Import generated model")
	if p != "" {
		startJob(p, "import")
	}
}
func openDemo() {
	url := "https://huggingface.co/spaces/tencent/Hunyuan3D-2"
	if engineMode == "trellis" {
		url = "https://huggingface.co/spaces/microsoft/TRELLIS.2"
	} else if engineMode == "color" {
		url = "https://huggingface.co/spaces/tencent/Hunyuan3D-2.1"
	}
	sh := syscall.NewLazyDLL("shell32.dll")
	sh.NewProc("ShellExecuteW").Call(hwnd, str("open"), str(url), 0, 0, 1)
	setStatus("Generate in the cloud demo, export GLB, then click Import mesh.")
}
func importMaterialDonor() {
	if busy || len(mesh.F) == 0 {
		setStatus("Generate or open the target mesh first")
		return
	}
	p, _ := choose(false, "Textured GLB (*.glb)|*.glb", "glb", "Select aligned textured donor GLB")
	if p != "" {
		startJob(p, "donor_import")
	}
}
func generateMaterialDonor() {
	if busy || len(mesh.F) == 0 || len(refs) == 0 {
		setStatus("Open target mesh and add reference photo first")
		return
	}
	i := refSelected
	if i < 0 || i >= len(refs) {
		i = 0
	}
	if u("MessageBoxW", hwnd, str("Upload selected photo to TRELLIS.2 to generate a textured donor? Your existing geometry stays local and unchanged. If the shapes do not match, transfer is rejected."), str("Generate and transfer 360 material"), 0x24) != 6 {
		return
	}
	startJob(refs[i].Source, "donor_ai")
}
func changeMaterial(fn func(*SurfaceMaterial)) {
	if busy || mesh.Surface == nil {
		return
	}
	saveUndo()
	fn(mesh.Surface)
	photo = true
	wire = false
	invalidate()
}
func materialMaskAt(x, y int) {
	if busy || mesh.Surface == nil {
		return
	}
	p, ok := PickSurface(mesh, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if !ok {
		return
	}
	_, _, v := basis(camera.Yaw, camera.Pitch)
	mesh.MaskSurface(p, v, brushRadius, materialRestore)
	layerDirty = true
	invalidate()
}
func startJob(path, mode string) {
	root, e := runtimeRoot()
	if e != nil {
		setStatus(e.Error())
		return
	}
	busy = true
	setStatus("Processing " + mode + ": " + filepath.Base(path))
	n := resolution
	if mode != "local" {
		n = 256
		if resolution == 128 {
			n = 320
		}
		if resolution == 160 {
			n = 384
		}
	}
	rr := []Ref(nil)
	target := Mesh{}
	if mode == "donor_ai" || mode == "donor_import" {
		target = mesh.Clone()
	}
	if mode == "project" || mode == "color" || mode == "trellis" {
		rr = projectionRefs()
	}
	go func() {
		progress := func(s string) {
			select {
			case aiUpdates <- s:
				u("PostMessageW", hwnd, 0x8002, 0, 0)
			default:
			}
		}
		if e := ensureRuntime(root, mode, progress); e != nil {
			results <- genResult{e: e}
			u("PostMessageW", hwnd, 0x8001, 0, 0)
			return
		}
		remoteMode := mode
		if mode == "project" {
			remoteMode = "shape"
		}
		if mode == "donor_ai" {
			remoteMode = "trellis"
		}
		if mode == "donor_import" {
			remoteMode = "import"
		}
		m, e := runEngine(root, path, n, remoteMode, progress)
		note := ""
		if ShouldFallbackToShape18(mode, e) {
			progress("Public AI rejected the 360s material request; retrying shape-only generation at reduced resolution.")
			fallback, fe := runEngine(root, path, min(n, 256), "shape", progress)
			if fe == nil {
				m, e = fallback, nil
				added := 0
				for _, r := range rr {
					if len(m.Layers) >= 16 {
						break
					}
					if layer, le := NewPhotoLayer(r); le == nil {
						m.Layers = append(m.Layers, layer)
						added++
					}
				}
				m.EstimateMissing = false
				note = fmt.Sprintf("Shape-only fallback succeeded; %d editable photo correction layers added. AI 360-degree material was unavailable due to the remote GPU limit.", added)
			} else {
				e = fmt.Errorf("public AI rejected its 360s material request; shape-only fallback also failed: %w", fe)
			}
		}
		if mode == "color" || mode == "trellis" {
			if e == nil && note == "" {
				e = RequireNeuralTexture(m)
			}
			if e != nil {
				e = fmt.Errorf("AI materials unavailable; previous model kept: %w", e)
			} else if note == "" {
				m, e = SeparateMaterial(m)
				note = "Neural 360 material is an independent 3D layer."
			}
		}
		if e == nil && mode == "project" {
			for _, r := range rr {
				l, pe := NewPhotoLayer(r)
				if pe == nil && len(m.Layers) < 16 {
					m.Layers = append(m.Layers, l)
				}
			}
			m.EstimateMissing = false
			note = "Shape generated with editable photo correction layers; hidden surfaces unchanged."
		}

		if e == nil && (mode == "donor_ai" || mode == "donor_import") {
			progress("Matching donor surfaces; preserving target geometry")
			var count int
			m, count, e = TransferMaterial(target, m)
			if e == nil {
				note = fmt.Sprintf("360 material transferred: %d/%d faces. Original geometry preserved.", count, len(target.F))
			}
		}
		results <- genResult{m, e, note, mode == "donor_ai" || mode == "donor_import"}
		u("PostMessageW", hwnd, 0x8001, 0, 0)
	}()
}

// Preview the actual photo without the obsolete silhouette mask.
func loadAIRef(path string, angle Angle) (Ref, error) {
	f, e := os.Open(path)
	if e != nil {
		return Ref{}, e
	}
	defer f.Close()
	im, _, e := image.Decode(f)
	if e != nil {
		return Ref{}, e
	}
	b := im.Bounds()
	w, h := b.Dx(), b.Dy()
	if w < 4 || h < 4 {
		return Ref{}, fmt.Errorf("Image too small")
	}
	scale := math.Min(1, 640.0/float64(max(w, h)))
	w = max(1, int(float64(w)*scale))
	h = max(1, int(float64(h)*scale))
	r := Ref{Name: filepath.Base(path), Source: path, Angle: angle, W: w, H: h, Pixels: make([]RGB, w*h), Mask: make([]bool, w*h)}
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			c := color.NRGBAModel.Convert(im.At(b.Min.X+x*b.Dx()/w, b.Min.Y+y*b.Dy()/h)).(color.NRGBA)
			i := y*w + x
			r.Pixels[i] = RGB{c.R, c.G, c.B}
			r.Mask[i] = c.A > 16
		}
	}
	return r, nil
}
func transform(v Vec, s, r float64) {
	if len(mesh.V) == 0 {
		return
	}
	if busy {
		return
	}
	if edit && selected < 0 {
		setStatus("Select a vertex in the viewport first.")
		return
	}
	saveUndo()
	if edit {
		if selected >= len(mesh.V) {
			return
		}
		mesh.V[selected] = mesh.V[selected].mul(s).add(v)
	} else {
		mesh.Transform(v, s, r)
	}
	setStatus("Mesh edited")
}
func exportFourViews() {
	if busy || len(mesh.F) == 0 {
		setStatus("Open a mesh first")
		return
	}
	p, _ := choose(true, "PNG image (*.png)|*.png", "png", "Export front / right / back / left")
	if p == "" {
		return
	}
	if filepath.Ext(p) == "" {
		p += ".png"
	}
	if e := SaveFourViews(mesh, p, photo); e != nil {
		setStatus(e.Error())
	} else {
		setStatus("Saved 4 views: front/right, back/left")
	}
}
func exportMesh() {
	if len(mesh.Modifiers) > 0 {
		setStatus("Apply or clear the modifier stack before export (Model > Mods)")
		return
	}
	p, _ := choose(true, "glTF binary (*.glb)|*.glb|Wavefront OBJ (*.obj)|*.obj|STL mesh (*.stl)|*.stl", "glb", "Export 3D mesh")
	if p == "" {
		return
	}
	if filepath.Ext(p) == "" {
		p += ".glb"
	}
	out := mesh
	if len(studio.ObjectTransforms)>0 {
		if !studioReady(){setStatus("Scene changed; rebuild mapping before export");return}
		var e error
		out,_,e=StudioRenderMesh(mesh,studio)
		if e!=nil{setStatus(e.Error());return}
		if len(out.F)==0{setStatus("No visible geometry to export");return}
		if e=Export(out,p);e!=nil{setStatus(e.Error())}else{setStatus("Exported transformed visible scene: "+filepath.Base(p))};return
	}
	if (len(mesh.Layers) > 0 || mesh.Surface != nil) && strings.EqualFold(filepath.Ext(p), ".glb") {
		if u("MessageBoxW", hwnd, str("Include visible photo and 3D material layers in this GLB? No exports base mesh only. Project layers stay editable."), str("Export colors"), 0x24) == 6 {
			var e error
			out, _, e = ComposeLayers(mesh)
			if e != nil {
				setStatus(e.Error())
				return
			}
		}
	}
	if e := Export(out, p); e != nil {
		setStatus(e.Error())
	} else {
		setStatus("Exported: " + filepath.Base(p))
	}
}

func projectFile(save bool) {
	p, _ := choose(save, "PhotoForge project (*.pf3d)|*.pf3d", "pf3d", "PhotoForge project")
	if p == "" {
		return
	}
	if busy && !save {
		return
	}
	if save {
		if filepath.Ext(p) == "" {
			p += ".pf3d"
		}
		e := SaveProject18(p, Project{mesh, refs, camera, resolution, studio})
		if e != nil {
			setStatus(e.Error())
		} else {
			setStatus("Project saved")
		}
		return
	}
	pr, e := ReadProject17(p)
	if e != nil {
		setStatus(e.Error())
		return
	}
	applyProject17(pr)
}
func applyProject17(pr Project) {
	stopStudio()
	spinning = false
	u("KillTimer", hwnd, 1)
	panel = "edit"
	setTool("object")
	wire = false
	regionMode17, poseTool = "", ""
	studioHeadSet, materialBrush = false, false
	modPreview = nil
	modelFace = -1
	mesh, refs, camera, resolution = pr.Mesh, pr.References, pr.Camera, aiResolution(pr.Resolution)
	stopStudio()
	studio = pr.Studio
	resetOutliner18()
	studioRename = false
	studioAdd = false
	layerDirty = true
	layerIndex = 0
	selected = -1
	refSelected = -1
	undo = nil
	redo = nil
	photo = hasColor(mesh)
	setStatus("Project opened")
}
func fill(dc uintptr, r rect, c uint32) {
	b := g("CreateSolidBrush", rgb(c))
	u("FillRect", dc, ptr(&r), b)
	g("DeleteObject", b)
}
func txt(dc uintptr, x, y int, s string, c uint32, small bool) {
	f := font
	if small {
		f = smallFont
	}
	g("SelectObject", dc, f)
	g("SetTextColor", dc, rgb(c))
	g("SetBkMode", dc, 1)
	w, _ := syscall.UTF16FromString(s)
	g("TextOutW", dc, i32(x), i32(y), ptr(&w[0]), uintptr(len(w)-1))
}
func R(x, y, w, h int) rect { return rect{int32(x), int32(y), int32(x + w), int32(y + h)} }
func button(dc uintptr, x, y, w, h int, label string, active bool, fn func()) {
	theme := DefaultTheme18()
	r := R(x, y, w, h)
	fill(dc, r, theme.ButtonColor(active))
	fill(dc, R(x, y, w, 1), theme.Border)
	fill(dc, R(x, y+h-1, w, 1), theme.Border)
	if active {
		fill(dc, R(x, y, 3, h), theme.Accent)
	}
	color := theme.Muted
	if active { color = theme.Text }
	txt(dc, x+8, y+(h-17)/2, label, color, true)
	buttons = append(buttons, Button{r, label, fn, active})
}
func colorCard18(dc uintptr, x, y, w, h int, label string, color uint32, active bool, fn func()) {
	r := R(x, y, w, h)
	theme := DefaultTheme18()
	fill(dc, r, theme.ButtonColor(active))
	fill(dc, R(x, y, w, 1), theme.Border)
	if active { fill(dc, R(x, y, 3, h), theme.Accent) }
	fill(dc, R(x+7, y+6, 25, h-12), color)
	txt(dc, x+39, y+(h-17)/2, label, theme.Text, true)
	buttons = append(buttons, Button{r, label, fn, active})
}
func methodCard18(dc uintptr, x, y, w, h int, title, description, detail string, active bool, fn func()) {
	r := R(x, y, w, h)
	theme := DefaultTheme18()
	fill(dc, r, theme.ButtonColor(active))
	fill(dc, R(x, y, w, 1), theme.Border)
	if active { fill(dc, R(x, y, 3, h), theme.Accent) }
	txt(dc, x+8, y+3, title, theme.Text, false)
	txt(dc, x+8, y+20, description, theme.Muted, true)
	txt(dc, x+8, y+36, detail, theme.Muted, true)
	buttons = append(buttons, Button{r, title, fn, active})
}
func dib(dc uintptr, x, y, w, h, sw, sh int, p []uint32) {
	if len(p) == 0 || w <= 0 || h <= 0 {
		return
	}
	b := bmi{Size: 40, W: int32(sw), H: -int32(sh), Planes: 1, Bits: 32}
	g("StretchDIBits", dc, i32(x), i32(y), i32(w), i32(h), 0, 0, i32(sw), i32(sh), ptr(&p[0]), ptr(&b), 0, 0x00cc0020)
	runtime.KeepAlive(p)
}
func draw(dc uintptr, w, h int) {
	buttons = nil
	theme := DefaultTheme18()
	fill(dc, R(0, 0, w, h), theme.Window)
	fill(dc, R(0, 0, w, 43), theme.Topbar)
	fill(dc, R(0, 42, w, 1), theme.Border)
	fill(dc, R(14, 8, 3, 27), theme.Accent)
	txt(dc, 24, 12, "PHOTOForge  3D", theme.Text, false)
	button(dc, 180, 8, 72, 27, "Open", false, func() { projectFile(false) })
	button(dc, 258, 8, 70, 27, "Save", false, func() { projectFile(true) })
	button(dc, 334, 8, 82, 27, "Export", false, exportMesh)
	button(dc, 422, 8, 66, 27, "Undo", false, func(){if outlinerActive18(){sceneHistoryStep18(false)}else{undoMesh()}})
	button(dc, 496, 8, 105, 27, "Auto rotate", spinning, func() {
		spinning = !spinning
		if spinning {
			u("SetTimer", hwnd, 1, 75, 0)
			setStatus("Auto rotate affects the preview only; model geometry is unchanged")
		} else {
			u("KillTimer", hwnd, 1)
			setStatus("Auto rotate stopped")
		}
		invalidate()
	})
	button(dc, 607, 8, 100, 27, "Import mesh", false, importModel)
	button(dc, 713, 8, 124, 27, "3D Materials", panel == "material", func() { panel = "material"; setTool("object"); photo = true; wire = false; invalidate() })
	button(dc, 843, 8, 104, 27, "4 Views PNG", false, exportFourViews)
	button(dc, 953, 8, 83, 27, "Recover", false, restore17)

	left, right, top := layout18.PanelSizesFor18(w, h)
	dockColumns18 = 1
	visibleDockGroups18 := []PanelGroup18(nil)
	dockVisibleGroupWidths18 = dockVisibleGroupWidths18[:0]
	dockDividerXs18 = dockDividerXs18[:0]
	if !layout18.HideProperties {
		if DockedPanelGroupCount18(layout18.Dock) > 1 && w >= 1040 {
			dockColumns18 = 2
			if w < 1140 { left = min(left, 180) }
		}
		visibleDockGroups18 = VisiblePanelDockGroups18(layout18.Dock, dockColumns18)
		if len(visibleDockGroups18) == 0 { visibleDockGroups18 = []PanelGroup18{{ID:"main", Tabs:[]string{"generate","edit","layers","model","view","scene"}, Active:"generate", Width:250}} }
		for _, group := range visibleDockGroups18 {
			width := group.Width
			if width == 0 { width = 250 }
			dockVisibleGroupWidths18 = append(dockVisibleGroupWidths18,width)
		}
		if len(dockVisibleGroupWidths18) == 1 {
			width := max(right,dockVisibleGroupWidths18[0])
			if w > 0 { width = min(width,max(240,w-left-8-320)) }
			dockVisibleGroupWidths18[0] = width
			right = width
		} else {
			maxDockWidth := max(480,w-left-8-320)
			total := 0
			for _, width := range dockVisibleGroupWidths18 { total += width }
			excess := max(0,total-maxDockWidth)
			for i:=len(dockVisibleGroupWidths18)-1;i>=0&&excess>0;i-- {
				reduce := min(excess,max(0,dockVisibleGroupWidths18[i]-240))
				dockVisibleGroupWidths18[i] -= reduce
				excess -= reduce
			}
			right = 0
			for _, width := range dockVisibleGroupWidths18 { right += width }
		}
		dockRegionStartX18 = w-right+12
	} else {
		dockRegionStartX18 = 0
		dockVisibleGroupIDs18 = dockVisibleGroupIDs18[:0]
	}
	dockRenderedRightWidth18 = right
	vx, vy, vw, vh := left+4, top, w-left-right-8, h-top-32
	if panel == "studio15" {
		vh -= 58
	}
	if vw < 100 || vh < 100 {
		viewport = rect{}
		return
	}
	viewport = R(vx, vy, vw, vh)
	fill(dc, R(0, 43, left, h-75), theme.Panel)
	fill(dc, R(w-right, 43, right, h-75), theme.Panel)
	fill(dc, R(left+4, 47, vw, top-51), theme.Surface)
	drawWorkspaces18(dc, vx+5, 53, vw-10)
	if !layout18.HideShelf {
		for k, t := range []string{"object", "edit", "sculpt", "paint"} {
			t := t
			button(dc, left+9+k*67, 88, 63, 26, strings.Title(t), toolMode == t, func() {
				setTool(t)
				if t == "sculpt" || t == "paint" || t == "edit" {
					panel = "edit"
				}
			})
		}
		button(dc, left+282, 88, 58, 26, "Solid", !wire && !photo, func() { wire = false; photo = false; invalidate() })
		button(dc, left+344, 88, 58, 26, "Color", !wire && photo, func() { wire = false; photo = true; invalidate() })
		button(dc, left+406, 88, 54, 26, "Wire", wire, func() { wire = true; invalidate() })
		button(dc, left+464, 88, 72, 26, "GPU Auto", gpu18Enabled, func() { gpu18Enabled = !gpu18Enabled; invalidate() })

		// Persistent editing shelf: direct manipulation tools and sculpt shortcuts.
		tools := ToolShelfLabels18(advancedShelf18)
		bw := (vw - 12) / len(tools)
		for k, label := range tools {
			label := label
			if label == "More tools" {
				button(dc, vx+5+k*bw, 123, bw-3, 27, label, false, func() {
					advancedShelf18 = true
					setStatus("Advanced sculpt tools shown")
				})
				continue
			}
			if label == "Basic" {
				button(dc, vx+5+k*bw, 123, bw-3, 27, label, false, func() {
					advancedShelf18 = false
					setStatus("Basic tools shown")
				})
				continue
			}
			mode := strings.ToLower(label)
			active := dragMode == mode && (toolMode == "object" || toolMode == "edit") || toolMode == "sculpt" && brush == mode
			if outlinerActive18() {
				active = (!transformPage18 && mode == "orbit") || (transformPage18 && mode == []string{"move", "rotate", "scale"}[transformMode18])
			}
			button(dc, vx+5+k*bw, 123, bw-3, 27, label, active, func() {
				if outlinerActive18() && (mode == "move" || mode == "rotate" || mode == "scale" || mode == "orbit") {
					if mode == "orbit" {
						transformPage18 = false
						invalidate()
					} else {
						sceneTransformMode18(map[string]int{"move": 0, "rotate": 1, "scale": 2}[mode])
					}
					return
				}
				if mode == "smooth" || mode == "cut" || mode == "grow" || mode == "shrink" {
					setTool("sculpt")
					brush = mode
					panel = "edit"
				} else {
					if toolMode != "object" && toolMode != "edit" {
						setTool("object")
					}
					if edit && (mode == "rotate" || mode == "scale") {
						setTool("object")
					}
					dragMode = mode
					panel = "edit"
				}
				invalidate()
			})
		}
	}
	// cap software viewport resolution while retaining accurate coordinate mapping
	scale := math.Min(1, math.Min(960.0/float64(vw), 720.0/float64(vh)))
	rw, rh := max(1, int(float64(vw)*scale)), max(1, int(float64(vh)*scale))
	c := camera
	c.PanX *= scale
	c.PanY *= scale
	dm := mesh
	if panel == "model" && modelPage == 4 && modPreview != nil {
		dm = *modPreview
	} else if photo && !wire {
		dm = displayMesh()
	}
	gpu18State = "CPU"
	if panel == "studio15" && studioReady() {
		st := SceneView18(studio,sceneRestActive18())
		if studioPage == 6 && regionMode17 != "" {
			st = RegionView18(st)
		}
		if studioAdd || (studioPage == 4 && poseTool != "") {
			st.Rig = StudioRig{}
			st.Objects = append([]StudioObject(nil), st.Objects...)
			for i := range st.Objects {
				st.Objects[i].Hidden = false
			}
		}
		sm, mats, e := StudioRenderMesh(mesh, st)
		if e == nil {
			dib(dc, vx, vy, vw, vh, rw, rh, renderStudio(sm, c, rw, rh, wire, photo, false, -1, &st.Light, mats, st.Shadows, st.ExtraLights...))
		} else {
			dib(dc, vx, vy, vw, vh, rw, rh, viewportRender18(dm, c, rw, rh, wire, photo, edit, selected))
		}
		if !sceneRestActive18() && !(studioPage==6 && regionMode17!=""){studioOverlay(dc)}
		if outlinerActive18(){
			label:="Scene view | Click: select | G/R/S: transform | F: frame"
			if sceneRestActive18(){label="Rest view | inspection only; export uses scene"}
			if studioObject>=0&&studioObject<len(studio.Objects){label+=" | "+outlinerShort18(studio.Objects[studioObject].Name,22)}
			txt(dc,vx+12,vy+34,label,0xf2b16b,true)
			drawSceneGizmo18(dc)
		}
	} else {
		dib(dc, vx, vy, vw, vh, rw, rh, viewportRender18(dm, c, rw, rh, wire, photo, edit, selected))
	}
	if panel == "studio15" {
		studioTimeline(dc, vx, vy, vw, vh)
	}
	modelHighlight(dc)
	drawPrecision(dc)
	txt(dc, vx+12, vy+12, fmt.Sprintf("Orthographic  |  %0.f° / %0.f°  |  %s", camera.Yaw, camera.Pitch, gpu18State), 0xc5ced9, true)
	if len(mesh.V) == 0 {
		txt(dc, vx+max(12, vw/2-110), vy+vh/2, "No model - add photo references", 0xe0e6ef, true)
	}
	txt(dc, vx+12, vy+vh-23, ToolHint18(toolMode, dragMode, brush), 0xa3b0c1, true)
	if !layout18.HideReferences {
		txt(dc, 12, 57, "REFERENCE IMAGES", 0x98b1c9, false)
		button(dc, 12, 84, 181, 30, "Angle: "+chosenAngle().Name, false, func() { angleIndex = (angleIndex + 1) % (len(angles) + 1); invalidate() })
		if angleIndex == len(angles) {
			button(dc, 12, 118, 88, 25, fmt.Sprintf("Yaw %g +", custom.Yaw), false, func() { custom.Yaw = math.Mod(custom.Yaw+15, 360); invalidate() })
			button(dc, 105, 118, 88, 25, fmt.Sprintf("Pitch %g +", custom.Pitch), false, func() {
				custom.Pitch += 15
				if custom.Pitch > 90 {
					custom.Pitch = -90
				}
				invalidate()
			})
		}
		button(dc, 12, 147, 181, 32, "+ Add photo", true, addRef)
		button(dc, 12, 184, 181, 27, "Remove selected", false, func() {
			if refSelected >= 0 && refSelected < len(refs) {
				refs = append(refs[:refSelected], refs[refSelected+1:]...)
				refSelected = -1
				invalidate()
			}
		})
		button(dc, 12, 216, 181, 25, "Set selected angle", false, func() {
			if refSelected >= 0 && refSelected < len(refs) {
				refs[refSelected].Angle = chosenAngle()
				setStatus("Updated reference angle")
			}
		})
		y := 247
		for k := 0; k < len(refs) && k < 8; k++ {
			i := k
			r := refs[i]
			label := r.Angle.Name + " / " + r.Name
			if len([]rune(label)) > 24 {
				label = string([]rune(label)[:23]) + "..."
			}
			button(dc, 12, y, 181, 26, label, i == refSelected, func() { refSelected = i; invalidate() })
			y += 30
		}
		if len(refs) > 8 {
			txt(dc, 12, y, fmt.Sprintf("+ %d more references", len(refs)-8), 0x9daab7, true)
			y += 22
		}
		if refSelected >= 0 && refSelected < len(refs) && y+110 < h-43 {
			r := refs[refSelected]
			p := make([]uint32, len(r.Pixels))
			for i, c := range r.Pixels {
				if r.Mask[i] {
					p[i] = uint32(c.R)<<16 | uint32(c.G)<<8 | uint32(c.B)
				} else {
					p[i] = 0x454950
				}
			}
			tw, th := 110, 110
			if r.W > r.H {
				th = max(1, 110*r.H/r.W)
			} else {
				tw = max(1, 110*r.W/r.H)
			}
			dib(dc, (205-tw)/2, y+5, tw, th, r.W, r.H, p)
		}
	}
	if !layout18.HideProperties {
		visibleGroups := visibleDockGroups18
		dockRegionStartX18 = w-right+12
		dockVisibleGroupIDs18 = dockVisibleGroupIDs18[:0]
		dockDividerXs18 = dockDividerXs18[:0]
		focusedWorkspacePanel := panel
		columnOffset := 0
		for col, group := range visibleGroups {
			columnWidth := dockVisibleGroupWidths18[col]
			x := dockRegionStartX18+columnOffset
			right := columnWidth
			panel = group.Active
			if group.ID == layout18.Dock.FocusedGroup && focusedWorkspacePanel != "" { panel = focusedWorkspacePanel }
			if panel == "scene" { panel = "studio15" }
			dockVisibleGroupIDs18 = append(dockVisibleGroupIDs18,group.ID)
			txt(dc,x,57,"WORKSPACE / INSPECTOR",theme.Muted,false)
			txt(dc,x,85,"  Collection",0xc3cbd6,true)
			button(dc,x+128,82,108,25,"Studio / Anim",panel=="studio15",func(){
				focusDockGroup18(group.ID)
				if next,err:=ActivatePanelTabInGroup18(layout18.Dock,group.ID,"scene");err==nil{layout18.Dock=next;saveDockPreferences18()}
				openStudio()
			})
			if len(mesh.V)>0 { txt(dc,x,108,"    > PhotoMesh",0xf2b16b,true) } else { txt(dc,x,108,"    (empty)",0x8c96a4,true) }
			groupIndex := DockedPanelGroupIndex18(layout18.Dock,group.ID)
			if groupIndex >= 0 {
				if col == 0 {
					groupIndex := DockedPanelGroupIndex18(layout18.Dock,layout18.Dock.FocusedGroup)
					if groupIndex < 0 { groupIndex = 0 }
					button(dc,x+2,112,28,22,"<",false,func(){
						next := PanelDockGroupStep18(layout18.Dock,layout18.Dock.FocusedGroup,-1)
						if next != "" { focusDockGroup18(next) }
					})
					button(dc,x+32,112,28,22,">",false,func(){
						next := PanelDockGroupStep18(layout18.Dock,layout18.Dock.FocusedGroup,1)
						if next != "" { focusDockGroup18(next) }
					})
					txt(dc,x+62,128,fmt.Sprintf("%d/%d",groupIndex+1,DockedPanelGroupCount18(layout18.Dock)),theme.Muted,true)
					button(dc,x+right-24-122,112,38,22,"Split",false,splitActiveDockPanel18)
					button(dc,x+right-24-82,112,38,22,"Move",false,moveActiveDockPanel18)
					button(dc,x+right-24-42,112,40,22,"Float",false,floatActiveDockPanel18)
				} else {
					txt(dc,x,112,fmt.Sprintf("DOCK GROUP %d",groupIndex+1),theme.Muted,true)
				}
				fill(dc,R(x,139,right-24,1),0x484d55)
				for i,key := range group.Tabs {
					key,i := key,i
					label := map[string]string{"generate":"Gen","edit":"Edit","layers":"Layers","model":"Model","view":"View","scene":"Scene"}[key]
					offset,span := Slot18(right-24,len(group.Tabs),i)
					tabButton18(dc,x+offset,149,span,27,label,key==group.Active,func(){
						focusDockGroup18(group.ID)
						focusedPanelTab18=PanelTabIndex18(key)
						persistDockActivePanel18(key)
						activatePanelTab18(key)
					})
					if focusedPanelTab18==PanelTabIndex18(key) && group.ID==layout18.Dock.FocusedGroup { focusPanelTabOutline18(dc,x+offset,149,span,27) }
				}
			}
		drawInspectorContent18(dc,x)
		columnOffset += columnWidth
		if col < len(visibleGroups)-1 { dockDividerXs18 = append(dockDividerXs18,dockRegionStartX18+columnOffset) }
		}
		for _, dividerX := range dockDividerXs18 {
			fill(dc,R(dividerX-2,139,4,h-169),theme.Border)
			fill(dc,R(dividerX-1,139,2,h-169),theme.Accent)
		}
		focused := panelGroupIndex18(layout18.Dock,layout18.Dock.FocusedGroup)
		if focused >= 0 { focusedPanelTab18 = PanelTabIndex18(layout18.Dock.Groups[focused].Active) }
		panel = focusedWorkspacePanel
	}
	fill(dc, R(0, h-30, w, 30), theme.Status)
	fill(dc, R(0, h-30, w, 1), theme.Border)
	txt(dc, 12, h-23, status, theme.Muted, true)
	drawLayout18(dc, w-218, h-28, 212)
	drawLayoutSplitters18(dc, w, h, left, right, top)
}
func in(r rect, x, y int) bool { return x >= int(r.L) && x < int(r.R) && y >= int(r.T) && y < int(r.B) }
func xy(v uintptr) (int, int)  { return int(int16(v & 65535)), int(int16((v >> 16) & 65535)) }
func pick(x, y int) {
	x -= int(viewport.L)
	y -= int(viewport.T)
	w, h := int(viewport.R-viewport.L), int(viewport.B-viewport.T)
	best := 100.0
	depth := -1e9
	selected = -1
	for i, v := range mesh.V {
		p := project(v, camera, w, h)
		d := (p.X-float64(x))*(p.X-float64(x)) + (p.Y-float64(y))*(p.Y-float64(y))
		if d < best-1 || (d < best+1 && d < 100 && p.Z > depth) {
			selected = i
			best = d
			depth = p.Z
		}
	}
	if selected >= 0 {
		setStatus(fmt.Sprintf("Vertex %d selected", selected))
	} else {
		setStatus("No vertex selected")
	}
}
func cutAt(x, y int) {
	if busy || len(mesh.F) == 0 {
		return
	}
	center, ok := PickSurface(mesh, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if !ok {
		setStatus("No surface selected")
		return
	}
	out, e := RemoveRegion(mesh, center, brushRadius)
	if e != nil {
		setStatus(e.Error())
		return
	}
	saveUndo()
	if modelAutoRelax {
		RelaxCap(&out, .12)
	}
	mesh = out
	selected = -1
	modelFace = -1
	setStatus("Region removed and capped; optional rim relaxation applied.")
}
func brushAt(x, y int) {
	if busy || len(mesh.V) == 0 {
		return
	}
	pick(x, y)
	if selected < 0 {
		return
	}
	center := mesh.V[selected]
	if toolMode == "sculpt" {
		switch brush {
		case "grow":
			mesh.ResizeRegion(center, brushRadius, 1+brushStrength*3)
		case "shrink":
			mesh.ResizeRegion(center, brushRadius, 1-brushStrength*3)
		default:
			mesh.Sculpt(center, brushRadius, brushStrength, brush)
		}
	} else {
		hidden := HideColorOverlays18(&mesh)
		mesh.Paint(center, brushRadius, palette[paintIndex])
		photo = true
		wire = false
		if hidden {
			setStatus("Paint applied; visible photo/3D overlays hidden, not deleted")
		}
	}
	selected = -1
	layerDirty = true
	invalidate()
}
func drawInspectorContent18(dc uintptr, x int) {
		if panel == "generate" {
			for i, key := range []string{"project", "shape", "trellis", "color", "local"} {
				info := GenerationMethodInfo18(key)
				key := key
				methodCard18(dc, x, 182+i*54, 236, 50, info.Label, info.Description, info.Detail, engineMode == key, func() {
					engineMode = key
					setStatus("Generation method: " + info.Label)
				})
			}
			lbl := "Generate model"
			if busy {
				lbl = "Processing..."
			}
			button(dc, x, 456, 236, 34, lbl, true, generate)
			button(dc, x, 496, 236, 30, "Add photo correction layers", false, recolor)
			txt(dc, x, 536, fmt.Sprintf("Vertices: %d", len(mesh.V)), 0xd0d7e2, true)
			txt(dc, x, 557, fmt.Sprintf("Triangles: %d", len(mesh.F)), 0xd0d7e2, true)
			txt(dc, x, 578, fmt.Sprintf("Texture maps: %d", len(mesh.Textures)), 0xd0d7e2, true)
			button(dc, x, 608, 236, 28, "Open cloud demo", false, openDemo)
			button(dc, x, 642, 236, 28, fmt.Sprintf("Quality: %d", map[int]int{96: 256, 128: 320, 160: 384}[resolution]), false, func() {
				if resolution == 96 {
					resolution = 128
				} else if resolution == 128 {
					resolution = 160
				} else {
					resolution = 96
				}
				invalidate()
			})
			button(dc, x, 676, 236, 28, "Open runtime / logs folder", false, func() {
				root, e := runtimeRoot()
				if e != nil {
					setStatus(e.Error())
					return
				}
				if e = os.MkdirAll(root, 0700); e != nil {
					setStatus(e.Error())
					return
				}
				sh := syscall.NewLazyDLL("shell32.dll")
				r, _, _ := sh.NewProc("ShellExecuteW").Call(hwnd, str("open"), str(root), 0, 0, 1)
				if r <= 32 {
					setStatus("Could not open runtime folder")
				} else {
					setStatus("Runtime files and logs: " + root)
				}
			})
		} else if panel == "material" {
			txt(dc, x, 187, "3D MATERIAL LAYER", 0xe2e8ef, false)
			button(dc, x, 214, 236, 28, "AI color existing shape", false, generateMaterialDonor)
			button(dc, x, 248, 236, 28, "Import textured GLB donor", false, importMaterialDonor)
			button(dc, x, 282, 236, 28, "Separate existing texture", false, func() {
				if busy {
					return
				}
				out, e := SeparateMaterial(mesh)
				if e != nil {
					setStatus(e.Error())
					return
				}
				saveUndo()
				mesh = out
				photo = true
				setStatus("Texture separated; geometry unchanged")
			})
			if s := mesh.Surface; s != nil {
				button(dc, x, 316, 114, 28, map[bool]string{true: "Hide material", false: "Show material"}[s.Visible], s.Visible, func() { changeMaterial(func(s *SurfaceMaterial) { s.Visible = !s.Visible }) })
				button(dc, x+120, 316, 116, 28, "Delete material", false, func() {
					if busy {
						return
					}
					saveUndo()
					mesh.Surface = nil
					setStatus("3D material deleted; base mesh kept")
				})
				button(dc, x, 350, 114, 28, "Erase brush", materialBrush && !materialRestore, func() { materialBrush = true; materialRestore = false; invalidate() })
				button(dc, x+120, 350, 116, 28, "Restore brush", materialBrush && materialRestore, func() { materialBrush = true; materialRestore = true; invalidate() })
				button(dc, x, 384, 114, 28, "Orbit mode", !materialBrush, func() { materialBrush = false; invalidate() })
				button(dc, x+120, 384, 116, 28, "Restore mask", false, func() {
					changeMaterial(func(s *SurfaceMaterial) {
						for i := range s.Mask {
							s.Mask[i] = s.UV[i].Texture >= 0
						}
					})
				})
				txt(dc, x, 423, fmt.Sprintf("Brush radius: %.2f", brushRadius), 0xc5ced9, true)
				button(dc, x, 449, 114, 28, "Radius -", false, func() { brushRadius = math.Max(.01, brushRadius*.8); invalidate() })
				button(dc, x+120, 449, 116, 28, "Radius +", false, func() { brushRadius = math.Min(1, brushRadius*1.25); invalidate() })
				button(dc, x, 485, 236, 28, "Bake 3D material (optional)", false, func() {
					if busy || !mesh.Surface.Visible {
						return
					}
					if u("MessageBoxW", hwnd, str("Bake visible material into base UVs? Undo restores the layer."), str("Bake 3D material"), 0x24) != 6 {
						return
					}
					saveUndo()
					mesh = ComposeSurface(mesh)
					setStatus("3D material baked")
				})
				txt(dc, x, 527, "Left: mask / orbit | Right: orbit", 0xaab9ca, true)
				txt(dc, x, 550, "Cut/subdivide: bake or delete first.", 0xaab9ca, true)
			} else {
				txt(dc, x, 324, "No 3D material layer yet.", 0xaab9ca, true)
				txt(dc, x, 347, "Donor must match shape & pose.", 0xaab9ca, true)
			}
			button(dc, x, 566, 236, 28, "Clear old photo / base colors", false, func() {
				if busy || len(mesh.F) == 0 {
					return
				}
				if u("MessageBoxW", hwnd, str("Remove old base colors and photo correction layers? The 3D material layer and geometry are kept. Undo restores old colors."), str("Clear old colors"), 0x24) != 6 {
					return
				}
				saveUndo()
				mesh.ClearOldColors()
				layerIndex = 0
				setStatus("Old base and photo colors cleared")
			})
			button(dc, x, 600, 236, 28, "Neural paint (external GPU)", false, startExistingPaint16)
		} else if panel == "layers" {
			txt(dc, x, 187, fmt.Sprintf("PHOTO LAYERS (%d)", len(mesh.Layers)), 0xe2e8ef, false)
			button(dc, x, 214, 114, 28, "+ Selected photo", false, addLayer)
			button(dc, x+120, 214, 116, 28, "Rebuild from refs", false, recolor)
			if l := activeLayer(); l != nil {
				button(dc, x, 248, 236, 28, fmt.Sprintf("%d/%d %s", layerIndex+1, len(mesh.Layers), l.Angle.Name), false, func() { layerIndex = (layerIndex + 1) % len(mesh.Layers); invalidate() })
				button(dc, x, 282, 114, 28, map[bool]string{true: "Hide layer", false: "Show layer"}[l.Visible], l.Visible, func() { modifyLayer(func(l *PhotoLayer) { l.Visible = !l.Visible }) })
				button(dc, x+120, 282, 116, 28, "Delete layer", false, func() {
					if busy {
						return
					}
					saveUndo()
					mesh.Layers = append(mesh.Layers[:layerIndex], mesh.Layers[layerIndex+1:]...)
					layerIndex = max(0, min(layerIndex, len(mesh.Layers)-1))
					invalidate()
				})
				button(dc, x, 316, 114, 28, "Drag to move", layerMode == "move", func() { layerMode = "move"; invalidate() })
				button(dc, x+120, 316, 116, 28, "Erase layer", layerMode == "erase", func() { layerMode = "erase"; invalidate() })
				button(dc, x, 350, 114, 28, "Restore brush", layerMode == "restore", func() { layerMode = "restore"; invalidate() })
				button(dc, x+120, 350, 116, 28, "Reset mask", false, func() { modifyLayer(func(l *PhotoLayer) { l.Erased = nil }) })
				button(dc, x, 384, 114, 28, "Scale -", false, func() { modifyLayer(func(l *PhotoLayer) { l.Scale = math.Max(.05, l.Scale/1.12) }) })
				button(dc, x+120, 384, 116, 28, "Scale +", false, func() { modifyLayer(func(l *PhotoLayer) { l.Scale = math.Min(20, l.Scale*1.12) }) })
				button(dc, x, 418, 114, 28, "Rotate -", false, func() { modifyLayer(func(l *PhotoLayer) { l.Rotation -= 5 }) })
				button(dc, x+120, 418, 116, 28, "Rotate +", false, func() { modifyLayer(func(l *PhotoLayer) { l.Rotation += 5 }) })
				button(dc, x, 452, 114, 28, "Reset transform", false, func() { modifyLayer(func(l *PhotoLayer) { l.U = 0; l.V = 0; l.Scale = 1; l.Rotation = 0 }) })
				button(dc, x+120, 452, 116, 28, "Angle: "+l.Angle.Name, false, func() {
					modifyLayer(func(l *PhotoLayer) {
						i := 0
						for j, a := range angles {
							if a == l.Angle {
								i = (j + 1) % len(angles)
								break
							}
						}
						l.Angle = angles[i]
					})
				})
				button(dc, x, 486, 114, 28, "Raise layer", false, func() {
					if busy || layerIndex >= len(mesh.Layers)-1 {
						return
					}
					saveUndo()
					mesh.Layers[layerIndex], mesh.Layers[layerIndex+1] = mesh.Layers[layerIndex+1], mesh.Layers[layerIndex]
					layerIndex++
					invalidate()
				})
				button(dc, x+120, 486, 116, 28, "Lower layer", false, func() {
					if busy || layerIndex < 1 {
						return
					}
					saveUndo()
					mesh.Layers[layerIndex], mesh.Layers[layerIndex-1] = mesh.Layers[layerIndex-1], mesh.Layers[layerIndex]
					layerIndex--
					invalidate()
				})
				button(dc, x, 520, 236, 28, map[bool]string{true: "Local approximation: ON", false: "Local approximation: OFF"}[mesh.EstimateMissing], mesh.EstimateMissing, func() {
					if busy {
						return
					}
					saveUndo()
					mesh.EstimateMissing = !mesh.EstimateMissing
					invalidate()
				})
				button(dc, x, 554, 236, 28, "Bake visible layers (optional)", false, bakeLayers)
				txt(dc, x, 590, layerStatus, 0xaab9ca, true)
				txt(dc, x, 611, "Left: layer | Right: orbit", 0xaab9ca, true)
				txt(dc, x, 632, "Local estimates are not AI textures.", 0xaab9ca, true)
			} else {
				txt(dc, x, 252, "Select a reference, then add layer.", 0xaab9ca, true)
			}
		} else if panel == "studio15" {
			studio15Panel(dc, x)
		} else if panel == "model" {
			modelPanel(dc, x)
		} else if panel == "edit" {
			button(dc, x, 185, 114, 27, "Undo", false, undoMesh)
			button(dc, x+120, 185, 116, 27, "Redo", false, redoMesh)
			if toolMode == "sculpt" {
				for k, t := range []string{"inflate", "deflate", "smooth", "flatten"} {
					t := t
					button(dc, x+(k%2)*120, 225+(k/2)*32, 114, 28, strings.Title(t), brush == t, func() { brush = t; invalidate() })
				}
				txt(dc, x, 305, fmt.Sprintf("Brush radius: %.2f", brushRadius), 0xc5ced9, true)
				button(dc, x, 328, 114, 28, "Radius -", false, func() { brushRadius = math.Max(.03, brushRadius*.8); invalidate() })
				button(dc, x+120, 328, 116, 28, "Radius +", false, func() { brushRadius = math.Min(1, brushRadius*1.25); invalidate() })
				txt(dc, x, 367, fmt.Sprintf("Strength: %.3f", brushStrength), 0xc5ced9, true)
				button(dc, x, 390, 114, 28, "Strength -", false, func() { brushStrength = math.Max(.005, brushStrength*.8); invalidate() })
				button(dc, x+120, 390, 116, 28, "Strength +", false, func() { brushStrength = math.Min(.2, brushStrength*1.25); invalidate() })
				txt(dc, x, 434, "Left drag: sculpt | Right: orbit", 0xaab9ca, true)
				button(dc, x, 458, 236, 28, "Remove + cap (click)", brush == "cut", func() { brush = "cut"; invalidate() })
				button(dc, x, 490, 114, 28, "Local grow", brush == "grow", func() { brush = "grow"; invalidate() })
				button(dc, x+120, 490, 116, 28, "Local shrink", brush == "shrink", func() { brush = "shrink"; invalidate() })
				txt(dc, x, 527, "Cut: small closed regions only", 0xaab9ca, true)
			} else if toolMode == "paint" {
				for k, c := range palette {
					k, c := k, c
					colorCard18(dc, x+(k%2)*120, 225+(k/2)*32, 114, 28, PaletteName18(k), uint32(c.R)<<16|uint32(c.G)<<8|uint32(c.B), paintIndex == k, func() {
						paintIndex = k
						setStatus("Selected " + PaletteName18(k) + "; drag on the model to paint")
					})
				}
				txt(dc, x, 365, "Selected: "+PaletteName18(paintIndex), 0xc5ced9, true)
				button(dc, x, 386, 236, 30, "Fill whole model", false, func() {
					if busy || len(mesh.F) == 0 {
						setStatus("Generate or import a model first")
						return
					}
					saveUndo()
					c := palette[paintIndex]
					if e := PaintAllFaces18(&mesh, c); e != nil {
						setStatus(e.Error())
						return
					}
					hidden := HideColorOverlays18(&mesh)
					photo, wire, layerDirty = true, false, true
					note := "Applied " + PaletteName18(paintIndex) + " to all base faces"
					if hidden {
						note += "; visible photo/3D layers hidden, not deleted"
					}
					setStatus(note)
				})
				txt(dc, x, 428, "Choose a swatch, then drag on the model.", 0xaab9ca, true)
				txt(dc, x, 449, "Fill whole model colors every base face.", 0xaab9ca, true)
				txt(dc, x, 478, fmt.Sprintf("Brush radius: %.2f", brushRadius), 0xc5ced9, true)
				button(dc, x, 501, 114, 28, "Radius -", false, func() { brushRadius = math.Max(.03, brushRadius*.8); invalidate() })
				button(dc, x+120, 501, 116, 28, "Radius +", false, func() { brushRadius = math.Min(1, brushRadius*1.25); invalidate() })
				txt(dc, x, 542, "Left-drag paints | Right-drag orbits", 0xaab9ca, true)
			}
			if toolMode == "sculpt" || toolMode == "paint" {
				// Brush workspace controls are intentionally grouped above.
			} else {
				button(dc, x, 225, 114, 28, "Smooth mesh", false, func() {
					if len(mesh.V) > 0 && !busy {
						saveUndo()
						mesh.Smooth()
						setStatus("Mesh smoothed")
					}
				})
				button(dc, x+120, 225, 116, 28, "Reset view", false, func() { camera = Camera{Yaw: 25, Pitch: 18, Zoom: 1}; invalidate() })
				txt(dc, x, 266, "Move object / selected vertex", 0xb9c3d0, true)
				for k, v := range []Vec{{-.08, 0, 0}, {.08, 0, 0}, {0, -.08, 0}, {0, .08, 0}, {0, 0, -.08}, {0, 0, .08}} {
					q := v
					label := []string{"X -", "X +", "Y -", "Y +", "Z -", "Z +"}[k]
					button(dc, x+(k%2)*120, 288+(k/2)*31, 114, 27, label, false, func() { transform(q, 1, 0) })
				}
				button(dc, x, 390, 114, 27, "Scale -", false, func() {
					if !edit {
						transform(Vec{}, .9, 0)
					}
				})
				button(dc, x+120, 390, 116, 27, "Scale +", false, func() {
					if !edit {
						transform(Vec{}, 1.1, 0)
					}
				})
				button(dc, x, 423, 114, 27, "Rotate -", false, func() {
					if !edit {
						transform(Vec{}, 1, -15)
					}
				})
				button(dc, x+120, 423, 116, 27, "Rotate +", false, func() {
					if !edit {
						transform(Vec{}, 1, 15)
					}
				})
				button(dc, x, 460, 236, 28, "Subdivide triangles", false, func() {
					if busy || len(mesh.F) == 0 {
						return
					}
					saveUndo()
					if e := mesh.Subdivide(); e != nil {
						setStatus(e.Error())
					} else {
						setStatus("Subdivided; smooth separately if needed")
					}
				})
				button(dc, x, 495, 236, 28, "Mirror X", false, func() {
					if busy || len(mesh.F) == 0 {
						return
					}
					saveUndo()
					for i := range mesh.V {
						mesh.V[i].X *= -1
					}
					for i := range mesh.F {
						mesh.F[i].B, mesh.F[i].C = mesh.F[i].C, mesh.F[i].B
						if mesh.Surface != nil {
							mesh.Surface.UV[i].Points[1], mesh.Surface.UV[i].Points[2] = mesh.Surface.UV[i].Points[2], mesh.Surface.UV[i].Points[1]
						}
						if len(mesh.UV) == len(mesh.F) {
							mesh.UV[i].Points[1], mesh.UV[i].Points[2] = mesh.UV[i].Points[2], mesh.UV[i].Points[1]
						}
					}
					setStatus("Mirrored X")
				})
			}
		} else {
			button(dc, x, 185, 236, 28, "Fit model / reset view", false, func() { camera = Camera{Yaw: 25, Pitch: 18, Zoom: 1}; invalidate() })
			button(dc, x, 372, 236, 28, "4-view material audit", false, func() {
				if busy || len(mesh.F) == 0 {
					return
				}
				p, _ := choose(true, "JSON report (*.json)|*.json", "json", "Save four-view material coverage report")
				if p == "" {
					return
				}
				if filepath.Ext(p) == "" {
					p += ".json"
				}
				if e := SaveColorAudit18(mesh, p); e != nil {
					setStatus(e.Error())
				} else {
					setStatus("Four-view material coverage saved; not neural accuracy")
				}
			})
			for k, a := range angles[:6] {
				a := a
				button(dc, x+(k%2)*120, 225+k/2*32, 114, 28, a.Name, false, func() { camera.Yaw = a.Yaw; camera.Pitch = a.Pitch; invalidate() })
			}
			button(dc, x, 335, 236, 28, "Auto rotate preview", spinning, func() {
				spinning = !spinning
				if spinning {
					u("SetTimer", hwnd, 1, 75, 0)
					setStatus("Preview rotation only; model geometry is unchanged")
				} else {
					u("KillTimer", hwnd, 1)
					setStatus("Auto rotate stopped")
				}
				invalidate()
			})
		}
}

func drawFloatingInspector18(dc uintptr,w,h int,groupID string) {
	theme:=DefaultTheme18()
	fill(dc,R(0,0,w,h),theme.Window)
	fill(dc,R(0,0,w,38),theme.Topbar)
	fill(dc,R(0,37,w,1),theme.Border)
	txt(dc,12,12,"FLOATING INSPECTOR",theme.Text,true)
	button(dc,w-72,6,60,26,"Dock",false,func(){dockFloatingPanelGroup18(groupID)})
	i:=panelGroupIndex18(layout18.Dock,groupID)
	if i<0 { txt(dc,12,82,"Panel group unavailable",theme.Muted,false); return }
	group:=layout18.Dock.Groups[i]
	labels:=map[string]string{"generate":"Gen","edit":"Edit","layers":"Layers","model":"Model","view":"View","scene":"Scene"}
	for n,key:=range group.Tabs {
		key:=key
		offset,span:=Slot18(w-24,len(group.Tabs),n)
		tabButton18(dc,12+offset,48,span,28,labels[key],key==group.Active,func(){
			next,err:=ActivatePanelTabInDetachedGroup18(layout18.Dock,group.ID,key)
			if err!=nil { setStatus(err.Error()); return }
			layout18.Dock=next
			saveDockPreferences18()
			setStatus("Floating panel: "+labels[key])
		})
	}
	oldPanel:=panel
	panel=group.Active
	if panel=="scene" { panel="studio15" }
	drawInspectorContent18(dc,12)
	panel=oldPanel
	fill(dc,R(0,h-26,w,26),theme.Status)
	txt(dc,10,h-19,status,theme.Muted,true)
}

func createFloatingInspector18(groupID string) bool {
	if floatingInspectorByGroup18(groupID)!=nil { return false }
	if !floatingClassRegistered18 {
		inst,_,_:=kernel.NewProc("GetModuleHandleW").Call(0)
		name:=wide("PhotoForgeFloatingInspector18")
		wc:=wndclass{Size:uint32(unsafe.Sizeof(wndclass{})),Style:3,Proc:syscall.NewCallback(floatingWnd18),Instance:inst,Cursor:u("LoadCursorW",0,32512),Class:ptr(name)}
		if u("RegisterClassExW",ptr(&wc))==0 { return false }
		floatingClassRegistered18=true
	}
	inst,_,_:=kernel.NewProc("GetModuleHandleW").Call(0)
	name:=wide("PhotoForgeFloatingInspector18")
	h:=u("CreateWindowExW",0x80,ptr(name),str("PhotoForge 3D — Floating Inspector"),0x00cf0000,880,90,330,820,mainHWND18,0,inst,0)
	if h==0 { return false }
	ctx:=&FloatingInspector18{HWND:h,GroupID:groupID}
	floatingInspectors18=append(floatingInspectors18,ctx)
	u("ShowWindow",h,5)
	u("UpdateWindow",h)
	return true
}

func restoreFloatingInspector18() {
	detachedIDs:=make([]string,0,DetachedPanelGroupCount18(layout18.Dock))
	for _,group:=range layout18.Dock.Groups{if group.Detached{detachedIDs=append(detachedIDs,group.ID)}}
	for _,groupID:=range detachedIDs{
		if floatingInspectorByGroup18(groupID)!=nil{continue}
		if !createFloatingInspector18(groupID) {
			if restored,err:=DockPanelGroup18(layout18.Dock,groupID);err==nil {
				layout18.Dock=restored
				if i:=panelGroupIndex18(layout18.Dock,groupID);i>=0 { activatePanelTab18(layout18.Dock.Groups[i].Active) }
			}
			saveDockPreferences18()
			setStatus("Saved floating panel could not be restored; it was re-docked")
		} else {
			i:=panelGroupIndex18(layout18.Dock,groupID)
			if i>=0{setStatus("Restored floating "+layout18.Dock.Groups[i].Active+" panel")}
		}
	}
}

func floatingWnd18(h uintptr,m uint32,w,l uintptr) uintptr {
	oldHWND,oldButtons:=hwnd,buttons
	hwnd=h
	ctx:=floatingInspectorByHWND18(h)
	switch m {
	case 0x0f:
		if ctx==nil { result:=u("DefWindowProcW",h,uintptr(m),w,l);hwnd=oldHWND;buttons=oldButtons;return result }
		var ps paint
		dc:=u("BeginPaint",h,ptr(&ps))
		var client rect
		u("GetClientRect",h,ptr(&client))
		ww,hh:=int(client.R),int(client.B)
		if ww>0&&hh>0 {
			mem:=g("CreateCompatibleDC",dc)
			bm:=g("CreateCompatibleBitmap",dc,i32(ww),i32(hh))
			old:=g("SelectObject",mem,bm)
			buttons=nil
			drawFloatingInspector18(mem,ww,hh,ctx.GroupID)
			ctx.Buttons=append(ctx.Buttons[:0],buttons...)
			g("BitBlt",dc,0,0,i32(ww),i32(hh),mem,0,0,0x00cc0020)
			g("SelectObject",mem,old)
			g("DeleteObject",bm)
			g("DeleteDC",mem)
		}
		u("EndPaint",h,ptr(&ps))
		buttons=oldButtons
		hwnd=oldHWND
		return 0
	case 0x201:
		if ctx!=nil {
			x,y:=xy(l)
			buttons=ctx.Buttons
			for _,b:=range buttons{if in(b.r,x,y){b.fn();break}}
			if current:=floatingInspectorByHWND18(h);current!=nil{current.Buttons=append(current.Buttons[:0],buttons...)}
		}
		buttons=oldButtons
		hwnd=oldHWND
		return 0
	case 0x100,0x102:
		oldPanel:=panel
		if ctx!=nil {
			if i:=panelGroupIndex18(layout18.Dock,ctx.GroupID);i>=0 {
				panel=layout18.Dock.Groups[i].Active
				if panel=="scene" { panel="studio15" }
			}
		}
		hwnd=mainHWND18
		result:=wnd(mainHWND18,m,w,l)
		panel=oldPanel
		hwnd=oldHWND
		buttons=oldButtons
		return result
	case 0x113:
		if spinning { camera.Yaw=math.Mod(camera.Yaw+2,360); invalidate() }
		hwnd=oldHWND
		buttons=oldButtons
		return 0
	case 0x10:
		if ctx!=nil { dockFloatingPanelGroup18(ctx.GroupID) }
		hwnd=oldHWND
		buttons=oldButtons
		return 0
	case 0x5:
		invalidate()
		hwnd=oldHWND
		buttons=oldButtons
		return 0
	case 0x14:
		hwnd=oldHWND
		buttons=oldButtons
		return 1
	case 2:
		removeFloatingInspector18(h)
		hwnd=oldHWND
		buttons=oldButtons
		return 0
	}
	result:=u("DefWindowProcW",h,uintptr(m),w,l)
	hwnd=oldHWND
	buttons=oldButtons
	return result
}

func wnd(h uintptr, m uint32, w, l uintptr) uintptr {
	switch m {
	case 0x8004:
		finishSemantic18()
		return 0
	case 0x8003:
		busy = false
		setStatus(<-sequenceDone)
		return 0
	case 0x8002:
		select {
		case s := <-aiUpdates:
			setStatus(s)
		default:
		}
		return 0
	case 0x113:
		if w == 17 {
			autosave17()
			return 0
		}
		if w == 15 {
			studioTick()
			return 0
		}
		if spinning && !dragging {
			camera.Yaw = math.Mod(camera.Yaw+2, 360)
			invalidate()
		}
		return 0
	case 0x8001:
		res := <-results
		busy = false
		if res.e != nil {
			setStatus(FriendlyAIError18(res.e))
		} else {
			saveUndo()
			mesh = res.m
			if !res.preserveStudio {
				studio = StudioScene{}
				resetOutliner18()
			}
			stopStudio()
			studioAdd = false
			studioRename = false
			modelFace = -1
			layerDirty = true
			layerIndex = 0
			if mesh.Surface != nil {
				panel = "material"
				materialBrush = false
				setTool("object")
			} else if len(mesh.Layers) > 0 {
				panel = "layers"
				setTool("object")
			}
			photo = hasColor(mesh)
			selected = -1
			if res.note != "" {
				setStatus(res.note)
			} else {
				setStatus(fmt.Sprintf("Mesh: %d vertices / %d triangles", len(mesh.V), len(mesh.F)))
			}
		}
		return 0
	case 0x14:
		return 1
	case 0x24: // WM_GETMINMAXINFO
		mm := (*[5]pt)(unsafe.Pointer(l))
		mm[3] = pt{1060, 700}
		return 0
	case 0x5:
		windowW, windowH = int(l&65535), int(l>>16&65535)
		invalidate()
		return 0
	case 0xf:
		var ps paint
		dc := u("BeginPaint", h, ptr(&ps))
		var r rect
		u("GetClientRect", h, ptr(&r))
		ww, hh := int(r.R), int(r.B)
		if ww > 0 && hh > 0 {
			mem := g("CreateCompatibleDC", dc)
			bm := g("CreateCompatibleBitmap", dc, i32(ww), i32(hh))
			old := g("SelectObject", mem, bm)
			draw(mem, ww, hh)
			g("BitBlt", dc, 0, 0, i32(ww), i32(hh), mem, 0, 0, 0x00cc0020)
			g("SelectObject", mem, old)
			g("DeleteObject", bm)
			g("DeleteDC", mem)
		}
		u("EndPaint", h, ptr(&ps))
		return 0
	case 0x201, 0x204:
		x, y := xy(l)
		if m == 0x201 {
			if beginDockColumnResize18(x,y) { return 0 }
			focusDockRegionAt18(x, y)
			if beginPanelTabDrag18(x, y) { return 0 }
			if beginLayoutDrag18(x, y) {
				dragging = true
				moved = false
				lastX, lastY = x, y
				u("SetCapture", h)
				return 0
			}
			if startUV(x, y) {
				dragging = true
				lastX, lastY = x, y
				u("SetCapture", h)
				return 0
			}
			for _, b := range buttons {
				if in(b.r, x, y) {
					b.fn()
					return 0
				}
			}
		}
		if in(viewport, x, y) {
			if m == 0x201 && startSceneGizmoDrag18(x,y) {
				dragging = true
				moved = false
				lastX, lastY = x, y
				u("SetCapture", h)
				return 0
			}
			if m == 0x201 && sceneSelectClick18(x,y){return 0}
			if m == 0x201 && regionClick17(x, y) {
				return 0
			}
			if m == 0x201 && studioPoseClick(x, y) {
				return 0
			}
			if m == 0x201 && studioClick(x, y) {
				return 0
			}
			if m == 0x201 && panel == "model" {
				if modelPage == 5 {
					if startGizmo(x, y) {
						dragging = true
						lastX, lastY = x, y
						u("SetCapture", h)
						return 0
					}
					if precisionClick(x, y) {
						return 0
					}
				}
				modelClick(x, y)
				return 0
			}
			if m == 0x201 && (toolMode == "object" || toolMode == "edit") && panel == "edit" && dragMode != "orbit" && !busy && len(mesh.V) > 0 {
				if edit {
					pick(x, y)
					if selected < 0 {
						return 0
					}
				}
				saveUndo()
				transformDrag = true
				dragging = true
				moved = false
				pan = false
				lastX, lastY = x, y
				u("SetCapture", h)
				return 0
			}
			if m == 0x201 && panel == "material" && materialBrush && mesh.Surface != nil && !busy {
				dragging = true
				layerDrag = true
				lastX, lastY = x, y
				saveUndo()
				materialMaskAt(x, y)
				u("SetCapture", h)
				return 0
			}
			if m == 0x201 && panel == "layers" && activeLayer() != nil && !busy {
				dragging = true
				layerDrag = true
				lastX, lastY = x, y
				saveUndo()
				if layerMode != "move" {
					layerEditAt(x, y)
				}
				u("SetCapture", h)
				return 0
			}
			dragging = true
			if m == 0x201 && toolMode == "sculpt" && brush == "cut" {
				dragging = false
				cutAt(x, y)
				return 0
			}
			strokeActive = m == 0x201 && (toolMode == "sculpt" || toolMode == "paint") && !busy
			if strokeActive {
				saveUndo()
				brushAt(x, y)
			}
			pan = m == 0x204 && toolMode != "sculpt" && toolMode != "paint" && panel != "layers" && panel != "material" && panel != "model"
			lastX, lastY = x, y
			moved = false
			u("SetCapture", h)
		}
		return 0
	case 0x200:
		if dockColumnResizeActive18 {
			x,_:=xy(l)
			updateDockColumnResize18(x)
			return 0
		}
		if panelTabDragActive18 {
			x, y := xy(l)
			if math.Abs(float64(x-panelTabDragStartX18))+math.Abs(float64(y-panelTabDragStartY18)) >= 5 { panelTabDragMoved18 = true }
			return 0
		}
		if dragging {
			x, y := xy(l)
			dx, dy := x-lastX, y-lastY
			if dx != 0 || dy != 0 {
				moved = true
				if layoutDrag18 >= 0 {
					updateLayoutDrag18(x, y)
				} else if sceneGizmoActive18 {
					updateSceneGizmoDrag18(x, y)
				} else if gizmoAxis >= 0 {
					dragGizmo(dx, dy)
				} else if uvDragging {
					dragUV(dx, dy)
				} else if transformDrag {
					v := -1
					if edit {
						v = selected
					}
					if DragTransform(&mesh, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), dragMode, v, float64(dx), float64(dy)) {
						layerDirty = true
					}
				} else if layerDrag {
					if panel == "material" {
						materialMaskAt(x, y)
					} else if l := activeLayer(); l != nil {
						if layerMode == "move" {
							l.U += float64(dx) / float64(max(1, int(viewport.R-viewport.L)))
							l.V -= float64(dy) / float64(max(1, int(viewport.B-viewport.T)))
							layerDirty = true
						} else {
							layerEditAt(x, y)
						}
					}
				} else if strokeActive {
					if dx*dx+dy*dy < 16 {
						return 0
					}
					brushAt(x, y)
				} else if pan {
					camera.PanX += float64(dx)
					camera.PanY += float64(dy)
				} else {
					camera.Yaw -= float64(dx) * .5
					camera.Pitch = math.Max(-89, math.Min(89, camera.Pitch+float64(dy)*.5))
				}
				lastX, lastY = x, y
				invalidate()
			}
		}
		return 0
	case 0x202, 0x205:
		if dockColumnResizeActive18 {
			finishDockColumnResize18(true)
			return 0
		}
		if panelTabDragActive18 {
			x, y := xy(l)
			finishPanelTabDrag18(x, y)
			return 0
		}
		if layoutDrag18 >= 0 {
			finishLayoutDrag18(true)
		}
		if sceneGizmoActive18 {
			finishSceneGizmoDrag18(true)
		}
		gizmoAxis = -1
		uvDragging = false
		if dragging {
			dragging = false
			transformDrag = false
			layerDrag = false
			strokeActive = false
			u("ReleaseCapture")
			if edit && !moved && !pan {
				x, y := xy(l)
				pick(x, y)
			}
		}
		return 0
	case 0x215:
		if dockColumnResizeActive18 { finishDockColumnResize18(false) }
		if panelTabDragActive18 {
			panelTabDragActive18 = false
			panelTabDragMoved18 = false
			panelTabDragKey18 = ""
			panelTabDragSource18 = ""
			u("ReleaseCapture")
		}
		if layoutDrag18 >= 0 {
			finishLayoutDrag18(false)
		}
		if sceneGizmoActive18 {
			finishSceneGizmoDrag18(false)
		}
		gizmoAxis = -1
		uvDragging = false
		transformDrag = false
		layerDrag = false
		dragging = false
		strokeActive = false
		return 0
	case 0x20a:
		delta := int16(w >> 16)
		camera.Zoom = math.Max(.15, math.Min(12, camera.Zoom*math.Pow(1.15, float64(delta)/120)))
		invalidate()
		return 0
	case 0x102:
		if outlinerChar18(w) {
			return 0
		}
		if panel == "studio15" && studioRenameChar(w) {
			return 0
		}
	case 0x100:
		if studioRename && panel == "studio15" {
			return 0
		}
		if outlinerKey18(w) {
			return 0
		}
		if u("GetAsyncKeyState", 0x11)&0x8000 != 0 {
			if u("GetAsyncKeyState", 0x10)&0x8000 != 0 && (w == 0x26 || w == 0x28) {
				nextGroup := PanelDockGroupStep18(layout18.Dock,layout18.Dock.FocusedGroup,map[uintptr]int{0x26:-1,0x28:1}[w])
				if nextGroup != "" && nextGroup != layout18.Dock.FocusedGroup { focusDockGroup18(nextGroup) }
				return 0
			}
			if u("GetAsyncKeyState", 0x10)&0x8000 != 0 && u("GetAsyncKeyState", 0x12)&0x8000 != 0 && (w == 0x25 || w == 0x27) {
				next, key, err := MoveFocusedPanelToAdjacentGroup18(layout18.Dock, map[uintptr]int{0x25: -1, 0x27: 1}[w])
				if err != nil {
					setStatus(err.Error())
				} else {
					layout18.Dock = next
					saveDockPreferences18()
					activatePanelTab18(key)
				}
				return 0
			}
			if w >= 0x70 && w <= 0x73 {
				toggleLayout18(int(w - 0x70))
				return 0
			}
			if u("GetAsyncKeyState", 0x10)&0x8000 != 0 && w >= '1' && w <= '6' {
				if key, ok := PanelTabShortcut18(int(w-'1')); ok {
					focusedPanelTab18 = int(w-'1')
					persistDockActivePanel18(key)
					activatePanelTab18(key)
					return 0
				}
			}
			if u("GetAsyncKeyState", 0x10)&0x8000 != 0 && (w == 0x25 || w == 0x27) {
				groupIndex := panelGroupIndex18(layout18.Dock, layout18.Dock.FocusedGroup)
				if groupIndex >= 0 {
					current := layout18.Dock.Groups[groupIndex].Active
					next := PanelDockTabStep18(layout18.Dock, current, map[uintptr]int{0x25:-1,0x27:1}[w])
					if next != current {
						persistDockActivePanel18(next)
						focusedPanelTab18 = PanelTabIndex18(next)
						activatePanelTab18(next)
					}
				}
				return 0
			}
			if u("GetAsyncKeyState", 0x12)&0x8000 != 0 && (w == 0x25 || w == 0x27) {
				current := ActiveWorkspace18(panel, toolMode, modelPage, preciseTab)
				switchWorkspace18(WorkspaceStep18(current, map[uintptr]int{0x25:-1,0x27:1}[w], len(workspaces18)))
				return 0
			}
			if w >= '1' && w <= '8' {
				switchWorkspace18(int(w - '1'))
				return 0
			}
			if w == 'Z' {
				if outlinerActive18(){sceneHistoryStep18(false)}else{undoMesh()}
			}
			if w == 'Y' {
				if outlinerActive18(){sceneHistoryStep18(true)}else{redoMesh()}
			}
		} else {
			switch w {
			case 0x09:
				if edit {
					setTool("object")
				} else {
					setTool("edit")
					panel = "edit"
				}
			case 'G', 'R', 'S':
				if outlinerActive18() {
					sceneTransformMode18(map[uintptr]int{'G':0,'R':1,'S':2}[w])
					return 0
				}
				if busy {
					return 0
				}
				if toolMode != "object" && toolMode != "edit" {
					setTool("object")
				}
				if edit && w != 'G' {
					setTool("object")
				}
				dragMode = map[uintptr]string{'G': "move", 'R': "rotate", 'S': "scale"}[w]
				panel = "edit"
				invalidate()
			case 0x1b:
				if layoutDrag18 >= 0 {
					finishLayoutDrag18(false)
					dragging = false
					u("ReleaseCapture")
					invalidate()
					return 0
				}
				if sceneGizmoActive18 {
					finishSceneGizmoDrag18(false)
					dragging = false
					u("ReleaseCapture")
					invalidate()
					return 0
				}
				dragMode = "orbit"
				invalidate()
			case 'F':
				if outlinerActive18(){outlinerFrame18();return 0}
				camera = Camera{Yaw: 25, Pitch: 18, Zoom: 1}
				invalidate()
			case 0x61:
				camera.Yaw = 0
				camera.Pitch = 0
				invalidate()
			case 0x63:
				camera.Yaw = 90
				camera.Pitch = 0
				invalidate()
			case 0x67:
				camera.Yaw = 0
				camera.Pitch = 90
				invalidate()
			}
		}
		return 0
	case 2:
		for _,window:=range append([]*FloatingInspector18(nil),floatingInspectors18...){if window.HWND!=0{u("DestroyWindow",window.HWND)}}
		closeGPU18()
		autosave17()
		u("PostQuitMessage", 0)
		return 0
	}
	return u("DefWindowProcW", h, uintptr(m), w, l)
}
func main() {
	runtime.LockOSThread()
	path, e := StartupPath18(os.Args[1:])
	var startup Project
	if e == nil && path != "" {
		startup, e = ReadProject17(path)
	}
	if e != nil {
		u("MessageBoxW", 0, str(e.Error()), str("PhotoForge 3D — Open project"), 0x10)
		os.Exit(2)
	}
	loadLayout18()
	u("SetProcessDPIAware")
	inst, _, _ := kernel.NewProc("GetModuleHandleW").Call(0)
	name := wide("PhotoForgeNative3D")
	wc := wndclass{Size: uint32(unsafe.Sizeof(wndclass{})), Style: 3, Proc: syscall.NewCallback(wnd), Instance: inst, Cursor: u("LoadCursorW", 0, 32512), Class: ptr(name)}
	if u("RegisterClassExW", ptr(&wc)) == 0 {
		return
	}
	font = g("CreateFontW", i32(-16), 0, 0, 0, 600, 0, 0, 0, 1, 0, 0, 5, 0, str("Segoe UI"))
	smallFont = g("CreateFontW", i32(-14), 0, 0, 0, 400, 0, 0, 0, 1, 0, 0, 5, 0, str("Segoe UI"))
	hwnd = u("CreateWindowExW", 0, ptr(name), str("PhotoForge 3D v0.18-Q | Professional Workspace"), 0x00cf0000, 100, 60, 1240, 820, 0, 0, inst, 0)
	if hwnd == 0 {
		return
	}
	mainHWND18 = hwnd
	if path != "" {
		applyProject17(startup)
	}
	u("ShowWindow", hwnd, 5)
	u("UpdateWindow", hwnd)
	restoreFloatingInspector18()
	if path != "" {
		u("SetWindowTextW", hwnd, str(fmt.Sprintf("PhotoForge 3D | %s | %d triangles | %s", filepath.Base(path), len(mesh.F), gpu18State)))
	}
	u("SetTimer", hwnd, 17, 60000, 0)
	var m msg
	for {
		r := u("GetMessageW", ptr(&m), 0, 0, 0)
		if int32(r) <= 0 {
			break
		}
		u("TranslateMessage", ptr(&m))
		u("DispatchMessageW", ptr(&m))
	}
	g("DeleteObject", font)
	g("DeleteObject", smallFont)
}

func hasColor(m Mesh) bool {
	if m.Surface != nil && m.Surface.Visible {
		return true
	}
	for _, l := range m.Layers {
		if l.Visible {
			return true
		}
	}
	if len(m.Textures) > 0 {
		return true
	}
	for _, f := range m.F {
		if max(int(f.Color.R), max(int(f.Color.G), int(f.Color.B)))-min(int(f.Color.R), min(int(f.Color.G), int(f.Color.B))) > 25 {
			return true
		}
	}
	return false
}
