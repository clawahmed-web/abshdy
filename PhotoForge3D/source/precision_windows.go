//go:build windows

package main

import (
	"bytes"
	"fmt"
	"image"
	"math"
)

var preciseTab = 0
var chosenEdge EdgeID
var hasEdge bool
var edgeBatch []EdgeID
var sectionOffset = .5
var knifeFirst EdgeID
var knifePending bool
var knifeMode bool
var boolResolution = 40
var gizmoMode = "move"
var gizmoAxis = -1
var uvDragging bool
var uvCorner = 0
var uvRect rect

func clearPrecision() { hasEdge = false; knifePending = false; edgeBatch = nil }
func precisionPanel(dc uintptr, x int) {
	for i, label := range []string{"Edges", "Boolean", "Gizmo", "UV map"} {
		i := i
		button(dc, x+i*60, 280, 58, 27, label, preciseTab == i, func() { preciseTab = i; clearPrecision(); invalidate() })
	}
	switch preciseTab {
	case 0:
		txt(dc, x, 317, fmt.Sprintf("Edge: %v | selected: %t", chosenEdge, hasEdge), 0xc5ced9, true)
		button(dc, x, 341, 114, 28, "Select edge", !knifeMode, func() { knifeMode = false; knifePending = false; invalidate() })
		button(dc, x+120, 341, 116, 28, "Knife", knifeMode, func() { knifeMode = true; knifePending = false; setStatus("Knife: click two edges of one triangle") })
		button(dc, x, 375, 236, 28, "Split edge at midpoint", false, func() {
			if !hasEdge || busy {
				return
			}
			out, _, e := SplitEdge(mesh, chosenEdge, .5)
			modelApply(out, e, "Shared edge split")
		})
		button(dc, x, 409, 236, 28, "Bevel convex crease", false, func() {
			if !hasEdge || busy {
				return
			}
			out, e := BevelConvexEdge(mesh, chosenEdge, modelStep)
			modelApply(out, e, "Convex edge bevel applied")
		})
		txt(dc, x, 444, fmt.Sprintf("Bevel width: %.4f", modelStep), 0xc5ced9, true)
		button(dc, x, 469, 114, 28, "Width -", false, func() { modelStep = math.Max(.001, modelStep/1.25); invalidate() })
		button(dc, x+120, 469, 116, 28, "Width +", false, func() { modelStep = math.Min(1, modelStep*1.25); invalidate() })
		txt(dc, x, 510, "Bevel: single closed convex shell.", 0xaab9ca, true)
		txt(dc, x, 532, "Knife: two edges on one triangle.", 0xaab9ca, true)
		button(dc, x, 552, 114, 27, "Add edge", false, func() {
			if hasEdge {
				for _, e := range edgeBatch {
					if e == chosenEdge {
						return
					}
				}
				if len(edgeBatch) < 16 {
					edgeBatch = append(edgeBatch, chosenEdge)
					invalidate()
				}
			}
		})
		button(dc, x+120, 552, 116, 27, "Clear edges", false, func() { edgeBatch = nil; invalidate() })
		button(dc, x, 583, 236, 27, fmt.Sprintf("Bevel selected (%d)", len(edgeBatch)), false, func() {
			if busy {
				return
			}
			out, e := BevelEdges(mesh, edgeBatch, modelStep)
			modelApply(out, e, "Multi-edge bevel complete")
		})
		button(dc, x, 614, 236, 27, "Select feature loop", false, func() {
			if !hasEdge {
				return
			}
			ids, e := FeatureLoop(mesh, chosenEdge, modelFace)
			if e != nil {
				setStatus(e.Error())
				return
			}
			edgeBatch = ids
			setStatus(fmt.Sprintf("Selected %d perimeter edges", len(ids)))
		})
		button(dc, x, 645, 236, 27, fmt.Sprintf("Section loop cut %.2f", sectionOffset), false, func() {
			if !hasEdge || busy {
				return
			}
			out, loop, e := SectionLoopCut(mesh, chosenEdge, sectionOffset)
			modelApply(out, e, "Section cut complete")
			if e == nil {
				edgeBatch = loop
				invalidate()
			}
		})
		button(dc, x, 676, 114, 27, "Offset -", false, func() { sectionOffset = math.Max(.05, sectionOffset-.05); invalidate() })
		button(dc, x+120, 676, 116, 27, "Offset +", false, func() { sectionOffset = math.Min(.95, sectionOffset+.05); invalidate() })
	case 1:
		txt(dc, x, 320, "Select shell A; other shell is B.", 0xc5ced9, true)
		txt(dc, x, 342, fmt.Sprintf("Shells: %d | Grid: %d", len(Shells(mesh)), boolResolution), 0xc5ced9, true)
		button(dc, x, 368, 114, 28, "Grid -", false, func() { boolResolution = max(16, boolResolution-8); invalidate() })
		button(dc, x+120, 368, 116, 28, "Grid +", false, func() { boolResolution = min(96, boolResolution+8); invalidate() })
		for i, op := range []string{"union", "difference", "intersection"} {
			op := op
			button(dc, x, 403+i*34, 236, 28, "Voxel "+op, false, func() { booleanShells(op) })
		}
		txt(dc, x, 512, "Overlap: remesh, UV/colors lost.", 0xf2b16b, true)
		txt(dc, x, 534, "Undo restores original shells.", 0xaab9ca, true)
	case 2:
		txt(dc, x, 320, "Select a shell, then drag X/Y/Z.", 0xc5ced9, true)
		for i, mode := range []string{"move", "rotate", "scale"} {
			mode := mode
			button(dc, x+i*80, 351, 76, 28, mode, gizmoMode == mode, func() { gizmoMode = mode; invalidate() })
		}
		txt(dc, x, 392, "Red X / Green Y / Blue Z", 0xaab9ca, true)
		txt(dc, x, 414, "Scale is along the selected axis.", 0xaab9ca, true)
		txt(dc, x, 436, "Right drag: orbit", 0xaab9ca, true)
	case 3:
		txt(dc, x, 316, "Click a face, then drag UV corners.", 0xc5ced9, true)
		uvRect = R(x+14, 344, 208, 208)
		drawUVMap(dc)
		button(dc, x, 560, 114, 28, "UV corner -", false, func() { uvCorner = (uvCorner + 2) % 3; invalidate() })
		button(dc, x+120, 560, 116, 28, "UV corner +", false, func() { uvCorner = (uvCorner + 1) % 3; invalidate() })
		txt(dc, x, 595, "Base UV only; overlays independent.", 0xaab9ca, true)
		button(dc, x, 619, 114, 27, "Island move U", false, func() { islandEdit(.025, 0, 1, 0) })
		button(dc, x+120, 619, 116, 27, "Island move V", false, func() { islandEdit(0, .025, 1, 0) })
		button(dc, x, 650, 114, 27, "Island scale +", false, func() { islandEdit(0, 0, 1.1, 0) })
		button(dc, x+120, 650, 116, 27, "Island rotate", false, func() { islandEdit(0, 0, 1, 15) })
		button(dc, x, 681, 236, 27, "Unwrap triangle atlas", false, func() {
			if busy {
				return
			}
			out, e := UnwrapTriangleAtlas(mesh)
			modelApply(out, e, "Padded triangle atlas created")
			if e == nil {
				photo = true
				wire = false
			}
		})
	}
}
func booleanShells(op string) {
	if busy {
		return
	}
	groups := Shells(mesh)
	if len(groups) != 2 || modelFace < 0 || modelFace >= len(mesh.F) {
		setStatus("Boolean: exactly two closed shells; select A first")
		return
	}
	other := -1
	for _, group := range groups {
		found := false
		for _, id := range group {
			if id == modelFace {
				found = true
				break
			}
		}
		if !found {
			other = group[0]
		}
	}
	if other < 0 {
		return
	}
	a, e := ShellCopy(mesh, modelFace)
	if e != nil {
		setStatus(e.Error())
		return
	}
	b, e := ShellCopy(mesh, other)
	if e != nil {
		setStatus(e.Error())
		return
	}
	if u("MessageBoxW", hwnd, str("Overlapping solids use approximate remesh and lose UVs/colors. Separated solids retain base UVs. Layers/modifiers are cleared. Undo restores original. Continue?"), str("Voxel Boolean"), 0x24) != 6 {
		return
	}
	out, e := DetailBoolean(Mesh{V: a.V, F: a.F, UV: a.UV, Textures: a.Textures}, Mesh{V: b.V, F: b.F, UV: b.UV, Textures: b.Textures}, op, boolResolution)
	modelApply(out, e, "Boolean complete; check surface and materials")
}
func precisionClick(x, y int) bool {
	if busy {
		return true
	}
	if preciseTab != 0 {
		return false
	}
	w, h := int(viewport.R-viewport.L), int(viewport.B-viewport.T)
	e, ok := PickEdge(mesh, camera, w, h, float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if !ok {
		setStatus("Click close to a visible triangle edge")
		return true
	}
	chosenEdge = e
	hasEdge = true
	modelFace, _, _ = PickFace(mesh, camera, w, h, float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if knifeMode {
		if !knifePending {
			knifeFirst = e
			knifePending = true
			setStatus("Knife: click second edge on same triangle")
		} else {
			out, err := KnifeFace(mesh, knifeFirst, e)
			knifePending = false
			modelApply(out, err, "Knife cut complete")
		}
	} else {
		setStatus(fmt.Sprintf("Selected edge %d - %d", e[0], e[1]))
	}
	return true
}
func line13(dc uintptr, a, b Point, c uint32, width int) {
	pen := g("CreatePen", 0, uintptr(width), rgb(c))
	old := g("SelectObject", dc, pen)
	g("MoveToEx", dc, i32(int(a.X)), i32(int(a.Y)), 0)
	g("LineTo", dc, i32(int(b.X)), i32(int(b.Y)))
	g("SelectObject", dc, old)
	g("DeleteObject", pen)
}
func vpPoint(v Vec) Point {
	p := project(v, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T))
	p.X += float64(viewport.L)
	p.Y += float64(viewport.T)
	return p
}
func gizmoPoints() (Point, [3]Point, bool) {
	var p [3]Point
	if modelFace < 0 || modelFace >= len(mesh.F) {
		return Point{}, p, false
	}
	ids, e := ConnectedPart(mesh, modelFace)
	if e != nil {
		return Point{}, p, false
	}
	center := Vec{}
	for _, i := range ids {
		center = center.add(mesh.V[i])
	}
	center = center.mul(1 / float64(len(ids)))
	o := vpPoint(center)
	s := float64(min(int(viewport.R-viewport.L), int(viewport.B-viewport.T))) * .36 * camera.Zoom
	if s <= 0 {
		return o, p, false
	}
	for i := 0; i < 3; i++ {
		p[i] = vpPoint(center.add(axisVector(i).mul(80 / s)))
	}
	return o, p, true
}
func drawPrecision(dc uintptr) {
	if panel != "model" || modelPage != 5 {
		return
	}
	saved := g("SaveDC", dc)
	defer g("RestoreDC", dc, saved)
	g("IntersectClipRect", dc, i32(int(viewport.L)), i32(int(viewport.T)), i32(int(viewport.R)), i32(int(viewport.B)))
	if preciseTab == 0 {
		for _, e := range edgeBatch {
			if edgeExists(mesh, e) {
				line13(dc, vpPoint(mesh.V[e[0]]), vpPoint(mesh.V[e[1]]), 0xffad45, 2)
			}
		}
	}
	if preciseTab == 0 && hasEdge && edgeExists(mesh, chosenEdge) {
		line13(dc, vpPoint(mesh.V[chosenEdge[0]]), vpPoint(mesh.V[chosenEdge[1]]), 0xffad45, 3)
	}
	if preciseTab == 2 {
		a, p, ok := gizmoPoints()
		if !ok {
			return
		}
		for i, b := range p {
			if math.Hypot(a.X-b.X, a.Y-b.Y) < 10 {
				continue
			}
			col := []uint32{0xef5252, 0x64d45d, 0x589cff}[i]
			line13(dc, a, b, col, 3)
			fill(dc, R(int(b.X)-4, int(b.Y)-4, 9, 9), col)
			txt(dc, int(b.X)+6, int(b.Y)-9, []string{"X", "Y", "Z"}[i], col, true)
		}
	}
}
func startGizmo(x, y int) bool {
	if busy || panel != "model" || modelPage != 5 || preciseTab != 2 {
		return false
	}
	a, p, ok := gizmoPoints()
	if !ok {
		return false
	}
	best := 10.
	axis := -1
	for i, b := range p {
		if math.Hypot(a.X-b.X, a.Y-b.Y) < 10 {
			continue
		}
		d, t := segmentDistance(float64(x), float64(y), a, b)
		if d < best && t > .25 {
			axis = i
			best = d
		}
	}
	if axis < 0 {
		return false
	}
	saveUndo()
	gizmoAxis = axis
	return true
}
func dragGizmo(dx, dy int) {
	if gizmoAxis < 0 || busy {
		return
	}
	v, ok := GizmoDelta(camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), gizmoAxis, float64(dx), float64(dy))
	if !ok {
		return
	}
	d := v.dot(axisVector(gizmoAxis))
	var out Mesh
	var e error
	switch gizmoMode {
	case "move":
		out, e = TransformPart(mesh, modelFace, v, 1, 0, gizmoAxis)
	case "rotate":
		out, e = TransformPart(mesh, modelFace, Vec{}, 1, d*120, gizmoAxis)
	case "scale":
		out, e = ScalePartAxis(mesh, modelFace, gizmoAxis, math.Exp(math.Max(-.2, math.Min(.2, d))))
	}
	if e == nil {
		mesh = out
		layerDirty = true
	} else {
		setStatus(e.Error())
	}
}
func uvPoint13(p UVPoint) Point {
	return Point{float64(uvRect.L) + p.U*float64(uvRect.R-uvRect.L), float64(uvRect.B) - p.V*float64(uvRect.B-uvRect.T), 0}
}
func currentUV() (FaceUV, bool) {
	if modelFace < 0 || modelFace >= len(mesh.F) || len(mesh.UV) != len(mesh.F) {
		return FaceUV{}, false
	}
	q := mesh.UV[modelFace]
	return q, q.Texture >= 0 && q.Texture < len(mesh.Textures)
}
func drawUVMap(dc uintptr) {
	fill(dc, uvRect, 0x20252c)
	q, ok := currentUV()
	if !ok {
		txt(dc, int(uvRect.L)+8, int(uvRect.T)+12, "Select textured face", 0xc5ced9, true)
		return
	}
	im, _, e := image.Decode(bytes.NewReader(mesh.Textures[q.Texture]))
	if e == nil {
		b := im.Bounds()
		p := make([]uint32, 208*208)
		for y := 0; y < 208; y++ {
			for x := 0; x < 208; x++ {
				r, g, bv, _ := im.At(b.Min.X+x*b.Dx()/208, b.Min.Y+y*b.Dy()/208).RGBA()
				p[y*208+x] = uint32(r>>8)<<16 | uint32(g>>8)<<8 | uint32(bv>>8)
			}
		}
		dib(dc, int(uvRect.L), int(uvRect.T), 208, 208, 208, 208, p)
	}
	saved := g("SaveDC", dc)
	defer g("RestoreDC", dc, saved)
	g("IntersectClipRect", dc, i32(int(uvRect.L)), i32(int(uvRect.T)), i32(int(uvRect.R)), i32(int(uvRect.B)))
	if ids, e := UVIsland(mesh, modelFace); e == nil {
		for _, id := range ids {
			if id == modelFace {
				continue
			}
			pts := mesh.UV[id].Points
			for j, p := range pts {
				line13(dc, uvPoint13(p), uvPoint13(pts[(j+1)%3]), 0x74b9d5, 1)
			}
		}
	}
	for i, a := range q.Points {
		p := uvPoint13(a)
		line13(dc, p, uvPoint13(q.Points[(i+1)%3]), 0xffad45, 2)
		col := uint32(0xffffff)
		if i == uvCorner {
			col = 0xffad45
		}
		fill(dc, R(int(p.X)-4, int(p.Y)-4, 9, 9), col)
	}
}
func startUV(x, y int) bool {
	if busy || panel != "model" || modelPage != 5 || preciseTab != 3 || !in(uvRect, x, y) {
		return false
	}
	q, ok := currentUV()
	if !ok {
		return false
	}
	best := 18.
	i := -1
	for k, a := range q.Points {
		p := uvPoint13(a)
		d := math.Hypot(float64(x)-p.X, float64(y)-p.Y)
		if d < best {
			best = d
			i = k
		}
	}
	if i < 0 {
		return false
	}
	saveUndo()
	uvCorner = i
	uvDragging = true
	return true
}
func dragUV(dx, dy int) {
	if e := MoveUVCorner(&mesh, modelFace, uvCorner, float64(dx)/208, -float64(dy)/208); e != nil {
		setStatus(e.Error())
		return
	}
	photo = true
	wire = false
	layerDirty = true
}
