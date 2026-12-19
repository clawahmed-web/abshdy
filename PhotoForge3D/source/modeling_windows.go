//go:build windows

package main

import (
	"fmt"
	"math"
)

var modelPage = 0
var modelAxis = 2
var modelFace = -1
var modelArmed = "select"
var modelCopy RegionCopy
var modelScale = .25
var modelRotation = 0.
var modelStep = .08
var modelInset = .2
var modelAutoRelax = true
var modelKind = "torus"

func showModel() {
	setTool("object")
	panel = "model"
	modelArmed = "select"
	modelFace = -1
	invalidate()
}
func modelApply(out Mesh, e error, note string) {
	if busy {
		return
	}
	if e != nil {
		setStatus(e.Error())
		return
	}
	saveUndo()
	mesh = out
	modelFace = -1
	selected = -1
	layerDirty = true
	setStatus(note)
}
func modelFaceStep(inset, height float64) {
	if busy {
		return
	}
	out, e := FaceStep(mesh, modelFace, inset, height)
	old := modelFace
	modelApply(out, e, "Face operation complete")
	if e == nil {
		modelFace = old
	}
}
func modelClick(x, y int) {
	if busy || modelPage == 4 {
		return
	}
	w, h := int(viewport.R-viewport.L), int(viewport.B-viewport.T)
	id, p, hit := PickFace(mesh, camera, w, h, float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if !hit {
		modelFace = -1
		if modelArmed == "primitive" && len(mesh.V) == 0 {
			c, e := Primitive(modelKind)
			if e != nil {
				setStatus(e.Error())
				return
			}
			out, e := PasteRegion(mesh, c, Vec{}, modelScale, modelRotation)
			old := len(mesh.F)
			modelApply(out, e, "Primitive added")
			if e == nil {
				modelFace = old
				modelPage = 3
				modelArmed = "select"
			}
			return
		}
		setStatus("Click a visible surface")
		return
	}
	modelFace = id
	switch modelArmed {
	case "copy":
		c, e := CopyRegion(mesh, p, brushRadius)
		if e != nil {
			setStatus(e.Error())
			return
		}
		modelCopy = c
		modelScale = 1
		modelRotation = 0
		modelArmed = "paste"
		setStatus(fmt.Sprintf("Copied %d faces. Click destination to paste.", len(c.F)))
	case "paste":
		out, e := PasteRegion(mesh, modelCopy, p.add(faceNormal(mesh, mesh.F[id]).mul(modelStep)), modelScale, modelRotation)
		old := len(mesh.F)
		modelApply(out, e, "Clone placed as separate shell; weld if compatible")
		if e == nil {
			modelFace = old
			modelPage = 3
			modelArmed = "select"
		}
	case "primitive":
		c, e := Primitive(modelKind)
		if e != nil {
			setStatus(e.Error())
			return
		}
		out, e := PasteRegion(mesh, c, p.add(faceNormal(mesh, mesh.F[id]).mul(modelStep)), modelScale, modelRotation)
		old := len(mesh.F)
		modelApply(out, e, "Primitive added as separate shell")
		if e == nil {
			modelFace = old
			modelPage = 3
			modelArmed = "select"
		}
	default:
		setStatus(fmt.Sprintf("Selected face %d / %d", id+1, len(mesh.F)))
	}
}
func modelUV(du, dv, scale, rot float64) {
	if busy {
		return
	}
	out := mesh.Clone()
	e := FaceUVEdit(&out, modelFace, du, dv, scale, rot)
	old := modelFace
	modelApply(out, e, "Selected face UV updated")
	if e == nil {
		modelFace = old
		photo = true
		wire = false
	}
}
func modelPanel(dc uintptr, x int) {
	for k, label := range []string{"Mesh", "Add", "UV", "Part", "Mods", "Tools", "Scene"} {
		k := k
		button(dc, x+k*34, 185, 33, 27, label, modelPage == k, func() { modelPage = k; modPreview = nil; modelArmed = "select"; invalidate() })
	}
	txt(dc, x, 221, ModelPageHelp18(modelPage), 0xaab9ca, true)
	button(dc, x, 245, 236, 27, "Select face: click the model", modelArmed == "select", func() { modelArmed = "select"; invalidate() })
	switch modelPage {
	case 0:
		button(dc, x, 280, 114, 28, "Extrude +", false, func() { modelFaceStep(0, modelStep) })
		button(dc, x+120, 280, 116, 28, "Extrude -", false, func() { modelFaceStep(0, -modelStep) })
		button(dc, x, 314, 114, 28, "Inset face", false, func() { modelFaceStep(modelInset, 0) })
		button(dc, x+120, 314, 116, 28, "Chamfer face", false, func() { modelFaceStep(modelInset, modelStep) })
		txt(dc, x, 350, fmt.Sprintf("Step %.3f / inset %.2f", modelStep, modelInset), 0xc5ced9, true)
		button(dc, x, 374, 114, 28, "Step -", false, func() { modelStep = math.Max(.001, modelStep/1.25); invalidate() })
		button(dc, x+120, 374, 116, 28, "Step +", false, func() { modelStep = math.Min(2, modelStep*1.25); invalidate() })
		button(dc, x, 408, 114, 28, "Inset -", false, func() { modelInset = math.Max(.05, modelInset-.05); invalidate() })
		button(dc, x+120, 408, 116, 28, "Inset +", false, func() { modelInset = math.Min(.9, modelInset+.05); invalidate() })
		button(dc, x, 442, 236, 28, "Subdivide", false, func() {
			if busy {
				return
			}
			out := mesh.Clone()
			e := out.Subdivide()
			modelApply(out, e, "Subdivision complete")
		})
		button(dc, x, 476, 236, 28, "Smooth mesh", false, func() {
			if busy || len(mesh.V) == 0 {
				return
			}
			out := mesh.Clone()
			out.Smooth()
			modelApply(out, validateAI(out), "Smooth complete")
		})
		button(dc, x, 513, 236, 28, "Extrude connected plane +", false, func() {
			old := modelFace
			out, e := ExtrudePlane(mesh, old, modelStep)
			modelApply(out, e, "Planar region extruded")
			if e == nil {
				modelFace = old
			}
		})
		txt(dc, x, 550, "Other operations act on triangles.", 0xaab9ca, true)
	case 1:
		button(dc, x, 280, 114, 28, "Copy region", modelArmed == "copy", func() { modelArmed = "copy"; invalidate() })
		button(dc, x+120, 280, 116, 28, "Paste region", modelArmed == "paste", func() { modelArmed = "paste"; invalidate() })
		txt(dc, x, 315, fmt.Sprintf("Copy radius %.2f | %d faces", brushRadius, len(modelCopy.F)), 0xc5ced9, true)
		button(dc, x, 337, 114, 27, "Radius -", false, func() { brushRadius = math.Max(.03, brushRadius*.8); invalidate() })
		button(dc, x+120, 337, 116, 27, "Radius +", false, func() { brushRadius = math.Min(3, brushRadius*1.25); invalidate() })
		for k, kind := range []string{"cube", "sphere", "cylinder", "torus"} {
			kind := kind
			button(dc, x+(k%2)*120, 373+(k/2)*32, 114, 28, map[string]string{"cube": "Cube", "sphere": "Sphere", "cylinder": "Cylinder", "torus": "Ring / torus"}[kind], modelArmed == "primitive" && modelKind == kind, func() { modelKind = kind; modelArmed = "primitive"; invalidate() })
		}
		button(dc, x, 437, 236, 28, "Keychain ring (vertical loop)", modelArmed == "primitive" && modelKind == "keyring", func() {
			modelKind = "keyring"
			modelScale = .35
			modelRotation = 0
			modelArmed = "primitive"
			setStatus("Keychain ring selected; click the model to place it as a separate part")
		})
		txt(dc, x, 469, "Closed loop with a through-hole; separate shell.", 0xaab9ca, true)
		txt(dc, x, 493, fmt.Sprintf("Size %.2f | Z rotation %.0f", modelScale, modelRotation), 0xc5ced9, true)
		button(dc, x, 516, 114, 28, "Size -", false, func() { modelScale = math.Max(.01, modelScale*.8); invalidate() })
		button(dc, x+120, 516, 116, 28, "Size +", false, func() { modelScale = math.Min(5, modelScale*1.25); invalidate() })
		button(dc, x, 550, 114, 28, "Rotate -", false, func() { modelRotation -= 15; invalidate() })
		button(dc, x+120, 550, 116, 28, "Rotate +", false, func() { modelRotation += 15; invalidate() })
		button(dc, x, 584, 236, 28, "Place at origin", false, func() {
			if busy {
				return
			}
			c, e := Primitive(modelKind)
			if e != nil {
				setStatus(e.Error())
				return
			}
			out, e := PasteRegion(mesh, c, Vec{}, modelScale, modelRotation)
			old := len(mesh.F)
			modelApply(out, e, "Primitive added")
			if e == nil {
				modelFace = old
				modelPage = 3
				modelArmed = "select"
			}
		})
		txt(dc, x, 620, "Click target to place. Parts stay separate.", 0xaab9ca, true)
	case 2:
		button(dc, x, 280, 114, 28, "UV left", false, func() { modelUV(-.025, 0, 1, 0) })
		button(dc, x+120, 280, 116, 28, "UV right", false, func() { modelUV(.025, 0, 1, 0) })
		button(dc, x, 314, 114, 28, "UV down", false, func() { modelUV(0, -.025, 1, 0) })
		button(dc, x+120, 314, 116, 28, "UV up", false, func() { modelUV(0, .025, 1, 0) })
		button(dc, x, 348, 114, 28, "UV scale -", false, func() { modelUV(0, 0, .9, 0) })
		button(dc, x+120, 348, 116, 28, "UV scale +", false, func() { modelUV(0, 0, 1.1, 0) })
		button(dc, x, 382, 114, 28, "UV rotate -", false, func() { modelUV(0, 0, 1, -10) })
		button(dc, x+120, 382, 116, 28, "UV rotate +", false, func() { modelUV(0, 0, 1, 10) })
		button(dc, x, 416, 114, 28, "Fill hole", false, func() {
			if busy {
				return
			}
			out, e := FillHole(mesh)
			modelApply(out, e, "Single boundary filled")
		})
		button(dc, x+120, 416, 116, 28, "Weld near", false, func() {
			if busy {
				return
			}
			out, n, e := WeldNear(mesh, .001)
			modelApply(out, e, fmt.Sprintf("Welded %d vertices", n))
		})
		button(dc, x, 450, 236, 28, "Auto relax cut rim", modelAutoRelax, func() { modelAutoRelax = !modelAutoRelax; invalidate() })
		button(dc, x, 484, 236, 28, "Inspect topology", false, func() {
			if len(mesh.V) == 0 {
				return
			}
			h := InspectMesh(mesh)
			setStatus(fmt.Sprintf("Boundary %d | Nonmanifold %d | Degenerate %d | Winding %d", h.Boundary, h.NonManifold, h.Degenerate, h.ReversedEdges))
		})
		txt(dc, x, 520, "UV edits preserve geometry.", 0xaab9ca, true)
		button(dc, x, 542, 236, 28, "Bridge two boundary loops", false, func() {
			if busy {
				return
			}
			out, e := BridgeBoundaries(mesh)
			modelApply(out, e, "Boundary loops bridged")
		})
		txt(dc, x, 578, "Bake/remove 3D layer before topology edits.", 0xaab9ca, true)
	case 3:
		count := 0
		if modelFace >= 0 && modelFace < len(mesh.F) {
			ids, _ := ConnectedPart(mesh, modelFace)
			count = len(ids)
		}
		txt(dc, x, 279, fmt.Sprintf("Selected shell: %d vertices", count), 0xc5ced9, true)
		for k, v := range []Vec{{-.05, 0, 0}, {.05, 0, 0}, {0, -.05, 0}, {0, .05, 0}, {0, 0, -.05}, {0, 0, .05}} {
			v := v
			button(dc, x+(k%2)*120, 303+(k/2)*31, 114, 28, []string{"Move X -", "Move X +", "Move Y -", "Move Y +", "Move Z -", "Move Z +"}[k], false, func() { applyPart(v, 1, 0) })
		}
		button(dc, x, 402, 114, 28, "Part size -", false, func() { applyPart(Vec{}, .9, 0) })
		button(dc, x+120, 402, 116, 28, "Part size +", false, func() { applyPart(Vec{}, 1.1, 0) })
		button(dc, x, 436, 236, 28, "Rotate axis: "+[]string{"X", "Y", "Z"}[modelAxis], false, func() { modelAxis = (modelAxis + 1) % 3; invalidate() })
		button(dc, x, 470, 114, 28, "Rotate -", false, func() { applyPart(Vec{}, 1, -15) })
		button(dc, x+120, 470, 116, 28, "Rotate +", false, func() { applyPart(Vec{}, 1, 15) })
		button(dc, x, 504, 114, 28, "Copy shell", false, func() {
			if busy {
				return
			}
			c, e := ShellCopy(mesh, modelFace)
			if e != nil {
				setStatus(e.Error())
				return
			}
			p := Vec{}
			for _, v := range c.V {
				p = p.add(v)
			}
			p = p.mul(1 / float64(len(c.V)))
			for i, v := range c.V {
				c.V[i] = v.sub(p)
			}
			modelCopy = c
			modelScale = 1
			modelRotation = 0
			modelPage = 1
			modelArmed = "paste"
			setStatus("Shell copied. Click destination.")
		})
		button(dc, x+120, 504, 116, 28, "Delete shell", false, func() {
			if busy {
				return
			}
			out, e := DeleteShell(mesh, modelFace)
			if e != nil {
				setStatus(e.Error())
				return
			}
			if u("MessageBoxW", hwnd, str("Delete selected connected shell? Undo is available."), str("Delete shell"), 0x24) == 6 {
				modelApply(out, nil, "Shell deleted")
			}
		})
		button(dc, x, 538, 114, 28, "Previous shell", false, func() { cycleShell(-1) })
		button(dc, x+120, 538, 116, 28, "Next shell", false, func() { cycleShell(1) })
	case 4:
		modifiersPanel(dc, x)
	case 5:
		precisionPanel(dc, x)
	case 6:
		scene14Panel(dc, x)

	}
}
func applyPart(v Vec, scale, deg float64) {
	if busy {
		return
	}
	old := modelFace
	out, e := TransformPart(mesh, old, v, scale, deg, modelAxis)
	modelApply(out, e, "Connected part transformed")
	if e == nil {
		modelFace = old
	}
}
func modelHighlight(dc uintptr) {
	if panel != "model" || modelPage == 4 || modelFace < 0 || modelFace >= len(mesh.F) {
		return
	}
	f := mesh.F[modelFace]
	w, h := int(viewport.R-viewport.L), int(viewport.B-viewport.T)
	_, _, view := basis(camera.Yaw, camera.Pitch)
	if faceNormal(mesh, f).dot(view) <= 0 {
		return
	}
	pen := g("CreatePen", 0, 2, rgb(0xffa345))
	old := g("SelectObject", dc, pen)
	saved := g("SaveDC", dc)
	g("IntersectClipRect", dc, i32(int(viewport.L)), i32(int(viewport.T)), i32(int(viewport.R)), i32(int(viewport.B)))
	for k, id := range []int{f.A, f.B, f.C, f.A} {
		p := project(mesh.V[id], camera, w, h)
		a, b := i32(int(p.X)+int(viewport.L)), i32(int(p.Y)+int(viewport.T))
		if k == 0 {
			g("MoveToEx", dc, a, b, 0)
		} else {
			g("LineTo", dc, a, b)
		}
	}
	g("RestoreDC", dc, saved)
	g("SelectObject", dc, old)
	g("DeleteObject", pen)
}
