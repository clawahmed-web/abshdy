//go:build windows

package main

import "fmt"

var sceneGizmoDrag18 SceneGizmoDrag18
var sceneGizmoActive18 bool

func drawSceneGizmo18(dc uintptr) {
	if !outlinerActive18() || !transformPage18 || sceneRestActive18() || !studioReady() || len(mesh.F) == 0 {
		return
	}
	if len(studio.Rig.Bones) > 0 {
		txt(dc, int(viewport.L)+12, int(viewport.T)+58, "Rig bound — scene gizmos locked", 0xf2b16b, true)
		return
	}
	w, h := int(viewport.R-viewport.L), int(viewport.B-viewport.T)
	geom, e := SceneGizmoGeometry18(mesh, studio, camera, w, h, studioObject, transformMode18, false)
	if e != nil {
		if e.Error() == "Selected object is outside the viewport; press F to frame it" {
			txt(dc, int(viewport.L)+12, int(viewport.T)+58, "Press F to frame the selected object", 0xf2b16b, true)
		}
		return
	}
	state := g("SaveDC", dc)
	defer g("RestoreDC", dc, state)
	g("IntersectClipRect", dc, i32(int(viewport.L)), i32(int(viewport.T)), i32(int(viewport.R)), i32(int(viewport.B)))
	colors := []uint32{0xef5b5b, 0x65cf77, 0x5d9cff}
	offset := func(p Point) Point {
		return Point{X: p.X + float64(viewport.L), Y: p.Y + float64(viewport.T), Z: p.Z}
	}
	o := offset(geom.Origin)
	for axis := 0; axis < 3; axis++ {
		if !geom.Visible[axis] {
			continue
		}
		if transformMode18 == 1 {
			ring := geom.Rings[axis]
			for i := 0; i+1 < len(ring); i++ {
				line13(dc, offset(ring[i]), offset(ring[i+1]), colors[axis], 2)
			}
			mid := offset(ring[12])
			fill(dc, R(int(mid.X)-4, int(mid.Y)-4, 9, 9), colors[axis])
			continue
		}
		end := offset(geom.Ends[axis])
		line13(dc, o, end, colors[axis], 4)
		fill(dc, R(int(end.X)-5, int(end.Y)-5, 11, 11), colors[axis])
		txt(dc, int(end.X)+7, int(end.Y)-9, []string{"X", "Y", "Z"}[axis], colors[axis], false)
	}
	fill(dc, R(int(o.X)-5, int(o.Y)-5, 11, 11), 0xf1f4f8)
	mode := []string{"Move", "Rotate", "Scale (uniform)"}[transformMode18]
	txt(dc, int(viewport.L)+12, int(viewport.T)+58, fmt.Sprintf("%s gizmo | Drag an axis handle | Esc cancels", mode), 0xf2b16b, true)
}

func startSceneGizmoDrag18(x, y int) bool {
	if busy || !outlinerActive18() || !transformPage18 || sceneRestActive18() || !studioReady() || !in(viewport, x, y) {
		return false
	}
	d, e := BeginSceneGizmoDrag18(
		mesh, studio, camera,
		int(viewport.R-viewport.L), int(viewport.B-viewport.T),
		studioObject, transformMode18,
		float64(x-int(viewport.L)), float64(y-int(viewport.T)), false,
	)
	if e != nil {
		if len(studio.Rig.Bones) > 0 {
			setStatus("Rig-bound objects are locked; rig-aware transforms are not implemented yet")
		}
		return false
	}
	sceneGizmoDrag18 = d
	sceneGizmoActive18 = true
	return true
}

func updateSceneGizmoDrag18(x, y int) {
	if !sceneGizmoActive18 {
		return
	}
	out, e := UpdateSceneGizmoDrag18(
		mesh, studio, &sceneGizmoDrag18,
		float64(x-int(viewport.L)), float64(y-int(viewport.T)),
	)
	if e != nil {
		restored, cancelErr := CancelSceneGizmoDrag18(mesh, studio, sceneGizmoDrag18)
		if cancelErr == nil {
			studio = restored
		}
		sceneGizmoActive18 = false
		sceneGizmoDrag18 = SceneGizmoDrag18{}
		if cancelErr != nil {
			setStatus(cancelErr.Error())
		} else {
			setStatus(e.Error())
		}
		return
	}
	studio = out
}

func finishSceneGizmoDrag18(commit bool) {
	if !sceneGizmoActive18 {
		return
	}
	d := sceneGizmoDrag18
	sceneGizmoActive18 = false
	sceneGizmoDrag18 = SceneGizmoDrag18{}
	if !commit {
		out, e := CancelSceneGizmoDrag18(mesh, studio, d)
		if e != nil {
			setStatus(e.Error())
			return
		}
		studio = out
		setStatus("Transform drag cancelled")
		return
	}
	if e := transformHistory18.Commit(mesh, studio, d.Before, d.Last); e != nil {
		out, cancelErr := CancelSceneGizmoDrag18(mesh, studio, d)
		if cancelErr == nil {
			studio = out
		}
		if cancelErr != nil {
			setStatus(cancelErr.Error())
		} else {
			setStatus(e.Error())
		}
		return
	}
	if d.Before == d.Last {
		setStatus("No transform change")
		return
	}
	setStatus(fmt.Sprintf("Object %d %s committed — Undo restores the previous transform", d.Object+1, []string{"move", "rotation", "scale"}[d.Mode]))
}
