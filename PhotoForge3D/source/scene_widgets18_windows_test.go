//go:build windows

package main

import (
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
	gpu18Enabled, recoveryOn17 = false, false
	advancedShelf18 = false
	defer func() {
		gpu18Enabled, recoveryOn17 = oldGPU, oldRecovery
		advancedShelf18, engineMode, paintIndex = oldAdvanced, oldEngine, oldPaint
		modelPage, modelKind = oldModelPage, oldModelKind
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
	defer func(){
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
	key:=func(k uintptr){u("SendMessageW",hwnd,0x100,k,0);refresh()}
	check:=func(ok bool, what string){t.Helper();if !ok{t.Fatalf("%s: %s",what,status)}}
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
	viewW, viewH := int(viewport.R-viewport.L), int(viewport.B-viewport.T)
	_, _, viewDir := basis(camera.Yaw, camera.Pitch)
	placedOnSurface := false
	for _, face := range mesh.F {
		if faceNormal(mesh, face).dot(viewDir) <= 0 {
			continue
		}
		screen := project(faceCenter(mesh, face), camera, viewW, viewH)
		if _, _, ok := PickFace(mesh, camera, viewW, viewH, screen.X, screen.Y); ok {
			clickPoint(int(viewport.L)+int(screen.X), int(viewport.T)+int(screen.Y))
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
