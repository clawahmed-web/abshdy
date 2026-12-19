//go:build windows

package main

import (
	"fmt"
	"math"
	"unicode"
)

const outlinerRows18 = 3

var outlinerQuery18 string
var outlinerFilter18 int
var outlinerEditing18 bool

func resetOutliner18() {
	outlinerQuery18, outlinerFilter18, outlinerEditing18 = "", 0, false
	studioObject, studioOffset = 0, 0
	transformPage18,transformMode18=false,0
	sceneRest18=false
	sceneGizmoActive18=false
	sceneGizmoDrag18=SceneGizmoDrag18{}
	transformHistory18.Clear()
}

func outlinerActive18() bool { return panel == "studio15" && studioPage == 3 }
func outlinerMatchesNow18() []int {
	return OutlinerMatches18(studio.Objects, outlinerQuery18, outlinerFilter18)
}
func updateOutliner18() {
	studioObject, studioOffset = OutlinerSelection18(outlinerMatchesNow18(), studioObject, outlinerRows18)
	invalidate()
}
func outlinerChar18(w uintptr) bool {
	if !outlinerActive18() || !outlinerEditing18 {
		return false
	}
	if busy || !studioReady() {
		outlinerEditing18 = false
		return true
	}
	switch w {
	case 13, 27:
		outlinerEditing18 = false
	case 8:
		r := []rune(outlinerQuery18)
		if len(r) > 0 {
			outlinerQuery18 = string(r[:len(r)-1])
		}
	default:
		if w <= 0xffff && unicode.IsPrint(rune(w)) && !(w >= 0xd800 && w <= 0xdfff) && len([]rune(outlinerQuery18)) < 64 {
			outlinerQuery18 += string(rune(w))
		}
	}
	updateOutliner18()
	return true
}
func outlinerKey18(w uintptr) bool {
	if !outlinerActive18() || studioRename || busy || !studioReady() {
		return false
	}
	if w == 'F' && u("GetKeyState", 0x11)&0x8000 != 0 {
		outlinerEditing18 = true
		invalidate()
		return true
	}
	if w == 0x26 || w == 0x28 {
		delta := 1
		if w == 0x26 {
			delta = -1
		}
		studioObject, studioOffset = OutlinerStep18(outlinerMatchesNow18(), studioObject, delta, outlinerRows18)
		invalidate()
		return true
	}
	return outlinerEditing18
}
func outlinerShort18(s string, n int) string {
	r := []rune(s)
	for i, c := range r {
		if unicode.IsControl(c) {
			r[i] = ' '
		}
	}
	if len(r) > n {
		return string(r[:n-1]) + "…"
	}
	return string(r)
}
func outlinerVisibilityAction18(action string) {
	if busy || !studioReady() {
		return
	}
	stopStudio()
	o, e := OutlinerVisibility18(studio.Objects, studioObject, action)
	if e != nil {
		setStatus(e.Error())
		return
	}
	studio.Objects = o
	studioRename, outlinerEditing18 = false, false
	updateOutliner18()
	setStatus("Scene visibility updated; mesh unchanged")
}
func outlinerFrame18() {
	if busy {
		return
	}
	stopStudio()
	c, e := FrameObject18(mesh, SceneView18(studio,sceneRestActive18()), studioObject, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T))
	if e != nil {
		setStatus(e.Error())
		return
	}
	camera = c
	setStatus("Selected object framed")
}
func drawOutliner18(dc uintptr, x int) {
	ids := outlinerMatchesNow18()
	studioObject, studioOffset = OutlinerSelection18(ids, studioObject, outlinerRows18)
	txt(dc, x, 222, fmt.Sprintf("Outliner / %d of %d", len(ids), len(studio.Objects)), 0xdce5f2, false)
	q := outlinerQuery18
	if q == "" {
		q = "Search (Ctrl+F)"
	}
	if outlinerEditing18 {
		q = outlinerQuery18 + "_"
	}
	button(dc, x, 247, 158, 27, outlinerShort18(q, 19), outlinerEditing18, func() {
		if !busy {
			studioRename = false
			outlinerEditing18 = true
			invalidate()
		}
	})
	button(dc, x+164, 247, 72, 27, "Clear", false, func() {
		outlinerQuery18 = ""
		studioRename, outlinerEditing18 = false, false
		updateOutliner18()
	})
	for i, label := range []string{"All", "Visible", "Hidden"} {
		i := i
		button(dc, x+i*80, 278, 76, 24, label, outlinerFilter18 == i, func() {
			outlinerFilter18 = i
			studioRename, outlinerEditing18 = false, false
			updateOutliner18()
		})
	}
	for j := 0; j < outlinerRows18 && studioOffset+j < len(ids); j++ {
		id := ids[studioOffset+j]
		o := studio.Objects[id]
		label := fmt.Sprintf("%d  %s", id+1, o.Name)
		if o.Hidden {
			label = "[H] " + label
		}
		button(dc, x, 306+j*26, 236, 24, outlinerShort18(label, 30), studioObject == id, func() {
			studioObject = id
			studioRename, outlinerEditing18 = false, false
			invalidate()
		})
	}
	if len(ids) == 0 {
		txt(dc, x, 322, "No matching objects", 0xaab9ca, true)
	}
	for j, delta := range []int{-outlinerRows18, outlinerRows18} {
		delta := delta
		button(dc, x+j*120, 385, 114, 25, []string{"Previous", "Next"}[j], false, func() {
			studioRename, outlinerEditing18 = false, false
			studioObject, studioOffset = OutlinerStep18(outlinerMatchesNow18(), studioObject, delta, outlinerRows18)
			invalidate()
		})
	}
	button(dc, x, 414, 114, 26, "Show all", false, func() { outlinerVisibilityAction18("show-all") })
	button(dc,x+120,414,116,26,map[bool]string{true:"View: Rest",false:"View: Scene"}[sceneRest18],sceneRest18,toggleSceneRest18)
	if studioObject < 0 || studioObject >= len(studio.Objects) {
		return
	}
	o := &studio.Objects[studioObject]
	button(dc, x, 444, 114, 26, "Hide / Show", o.Hidden, func() { outlinerVisibilityAction18("toggle") })
	button(dc, x+120, 444, 116, 26, "Isolate", false, func() { outlinerVisibilityAction18("isolate") })
	button(dc, x, 474, 114, 26, "Frame", false, outlinerFrame18)
	button(dc, x+120, 474, 116, 26, "Rename", studioRename, func() {
		if !busy {
			outlinerEditing18 = false
			studioRename = true
			studioName = o.Name
			invalidate()
		}
	})
	label := "Material / " + o.Name
	if studioRename {
		label = "Name: " + studioName + "_"
	}
	button(dc,x,503,114,24,"Material",!transformPage18,func(){transformPage18=false;invalidate()})
	button(dc,x+120,503,116,24,"Transform",transformPage18,func(){transformPage18=true;studioRename=false;invalidate()})
	if transformPage18 {drawObjectTransform18(dc,x);return}
	txt(dc, x, 529, outlinerShort18(label, 32), 0xc5ced9, true)
	for i, a := range []struct {
		name string
		v *float64
	}{{"Roughness", &o.Material.Roughness}, {"Metallic", &o.Material.Metallic}, {"Specular", &o.Material.Specular}} {
		a := a
		y := 550+i*28
		txt(dc, x, y+4, fmt.Sprintf("%s %.2f", a.name, *a.v), 0xc5ced9, true)
		for j, d := range []float64{-.1, .1} {
			d := d
			button(dc, x+144+j*46, y, 42, 25, []string{"-", "+"}[j], false, func() {
				if !busy {
					*a.v = math.Max(0, math.Min(1, *a.v+d))
					invalidate()
				}
			})
		}
	}
	button(dc, x, 636, 236, 26, "Reset material", false, func() {
		if !busy {
			o.Material = studioMaterial()
			invalidate()
		}
	})
}
