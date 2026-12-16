//go:build windows

package main

import (
	"fmt"
	"math"
	"path/filepath"
)

var poseTool string
var poseRadius = .25
var poseStrength = .25
var fxIndex int
var rigUndo16 *StudioRig
var sequenceDone = make(chan string, 1)

func studioPoseClick(x, y int) bool {
	if panel != "studio15" || studioPage != 4 || poseTool == "" || busy {
		return false
	}
	if studio.Rig.Check(mesh) != nil {
		setStatus("Bind current mesh first")
		return true
	}
	_, p, hit := PickFace(mesh, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if !hit {
		return true
	}
	stopStudio()
	old := studio.Rig
	switch poseTool {
	case "ik":
		r, d, e := SolveRigIK(mesh, old, studioBone, studio.Frame, p)
		if e != nil {
			setStatus(e.Error())
			return true
		}
		rigUndo16 = &old
		studio.Rig = r
		poseTool = ""
		setStatus(fmt.Sprintf("IK residual %.3f (approximate)", d))
	case "weight+", "weight-":
		a := poseStrength
		if poseTool == "weight-" {
			a = -a
		}
		r, n, e := PaintRigWeight(mesh, old, studioBone, p, poseRadius, a)
		if e != nil {
			setStatus(e.Error())
			return true
		}
		rigUndo16 = &old
		studio.Rig = r
		setStatus(fmt.Sprintf("Updated %d vertex weights", n))
	}
	return true
}
func studio16PosePanel(dc uintptr, x int) {
	if studio.Rig.Check(mesh) != nil {
		txt(dc, x, 226, "Bind current mesh in Rig first", 0xf2b16b, true)
		return
	}
	r := studio.Rig
	button(dc, x, 225, 236, 28, r.Bones[studioBone].Name+" (next)", false, func() { studioBone = (studioBone + 1) % len(studio.Rig.Bones); invalidate() })
	for i, t := range []string{"ik", "weight+", "weight-"} {
		t := t
		button(dc, x+i*80, 259, 76, 28, map[string]string{"ik": "IK target", "weight+": "Weight +", "weight-": "Weight -"}[t], poseTool == t, func() { stopStudio(); poseTool = t; invalidate() })
	}
	button(dc, x, 293, 114, 28, "Orbit", poseTool == "", func() { poseTool = ""; invalidate() })
	button(dc, x+120, 293, 116, 28, "Undo rig edit", false, func() {
		if rigUndo16 != nil && rigUndo16.Check(mesh) == nil {
			studio.Rig = *rigUndo16
			rigUndo16 = nil
			invalidate()
		}
	})
	txt(dc, x, 328, fmt.Sprintf("Radius %.2f / Strength %.2f", poseRadius, poseStrength), 0xc5ced9, true)
	button(dc, x, 349, 56, 25, "R -", false, func() { poseRadius = math.Max(.03, poseRadius*.8); invalidate() })
	button(dc, x+60, 349, 56, 25, "R +", false, func() { poseRadius = math.Min(2, poseRadius*1.25); invalidate() })
	button(dc, x+120, 349, 56, 25, "S -", false, func() { poseStrength = math.Max(.05, poseStrength-.05); invalidate() })
	button(dc, x+180, 349, 56, 25, "S +", false, func() { poseStrength = math.Min(1, poseStrength+.05); invalidate() })
	txt(dc, x, 382, "Rotation graph: selected bone", 0xc5ced9, true)
	fill(dc, R(x, 403, 236, 94), 0x1a2027)
	for _, y := range []int{418, 450, 482} {
		line13(dc, Point{X: float64(x), Y: float64(y)}, Point{X: float64(x + 236), Y: float64(y)}, 0x424b55, 1)
	}
	peak := 15.
	for _, k := range r.Keys {
		if k.Bone == studioBone {
			peak = math.Max(peak, math.Max(math.Abs(k.Rotation.X), math.Max(math.Abs(k.Rotation.Y), math.Abs(k.Rotation.Z))))
		}
	}
	for axis, cl := range []uint32{0xe76b69, 0x70c68a, 0x70b5f5} {
		old := Point{}
		for j := 0; j <= 100; j++ {
			f := j * studio.End / 100
			v := r.Rotation(studioBone, f)
			p := Point{X: float64(x) + float64(j)*2.35, Y: 450 - 40*[]float64{v.X, v.Y, v.Z}[axis]/peak}
			if j > 0 {
				line13(dc, old, p, cl, 1)
			}
			old = p
		}
	}
	px := float64(x) + 235*float64(studio.Frame)/float64(max(1, studio.End))
	line13(dc, Point{X: px, Y: 403}, Point{X: px, Y: 497}, 0xf7d68a, 1)
	button(dc, x, 505, 114, 28, "Key frame -1", false, func() { moveStudioKey16(-1) })
	button(dc, x+120, 505, 116, 28, "Key frame +1", false, func() { moveStudioKey16(1) })
	txt(dc, x, 544, "Click rest surface for IK / weights", 0xaab9ca, true)
	button(dc, x, 565, 236, 28, "Export PNG frame sequence", false, studioSequence16)
}
func moveStudioKey16(d int) {
	stopStudio()
	r, e := MoveRigKey(studio.Rig, studioBone, studio.Frame, studio.Frame+d)
	if e != nil || studio.Frame+d > studio.End {
		setStatus("Cannot move key to that frame")
		return
	}
	old := studio.Rig
	rigUndo16 = &old
	studio.Rig = r
	studioChangeFrame(studio.Frame + d)
}
func studioSequence16() {
	if busy || !studioReady() {
		return
	}
	stopStudio()
	p, _ := choose(true, "Sequence folder base (*.txt)|*.txt", "txt", "Choose output location (new folder created)")
	if p == "" {
		return
	}
	m, s, c := mesh.Clone(), studio, camera
	s.Objects = append([]StudioObject(nil), s.Objects...)
	s.ExtraLights = append([]StudioLight(nil), s.ExtraLights...)
	s.MaterialLayers = append([]MaterialLayer(nil), s.MaterialLayers...)
	s.Rig.Bones = append([]StudioBone(nil), s.Rig.Bones...)
	s.Rig.Keys = append([]StudioKey(nil), s.Rig.Keys...)
	s.Rig.Weights = append([]StudioWeight(nil), s.Rig.Weights...)
	step := s.End/240 + 1
	busy = true
	setStatus("Exporting PNG animation frames...")
	go func() {
		dir, e := ExportFrameSequence(m, s, c, filepath.Dir(p), 0, s.End, step, 640, 480, func(msg string) {
			select {
			case aiUpdates <- msg:
				u("PostMessageW", hwnd, 0x8002, 0, 0)
			default:
			}
		})
		msg := "Sequence saved: " + dir
		if e != nil {
			msg = "Sequence failed: " + e.Error() + " (partial folder: " + dir + ")"
		}
		sequenceDone <- msg
		u("PostMessageW", hwnd, 0x8003, 0, 0)
	}()
}
func studio16FXPanel(dc uintptr, x int) {
	txt(dc, x, 224, fmt.Sprintf("Extra lights %d / 4", len(studio.ExtraLights)), 0xc5ced9, true)
	button(dc, x, 245, 114, 28, "Add fill", false, func() {
		if len(studio.ExtraLights) < 4 {
			studio.ExtraLights = append(studio.ExtraLights, StudioLight{"point", Vec{3, -2, 4}, .5, 0, .5})
			fxIndex = len(studio.ExtraLights) - 1
			invalidate()
		}
	})
	button(dc, x+120, 245, 116, 28, "Remove light", false, func() {
		if len(studio.ExtraLights) > 0 {
			fxIndex = max(0, min(fxIndex, len(studio.ExtraLights)-1))
			studio.ExtraLights = append(studio.ExtraLights[:fxIndex], studio.ExtraLights[fxIndex+1:]...)
			invalidate()
		}
	})
	if len(studio.ExtraLights) > 0 {
		fxIndex = max(0, min(fxIndex, len(studio.ExtraLights)-1))
		l := &studio.ExtraLights[fxIndex]
		button(dc, x, 279, 114, 28, fmt.Sprintf("Light %d (next)", fxIndex+1), false, func() { fxIndex = (fxIndex + 1) % len(studio.ExtraLights); invalidate() })
		button(dc, x+120, 279, 116, 28, l.Kind, false, func() {
			switch l.Kind {
			case "point":
				l.Kind = "area"
			case "area":
				l.Kind = "directional"
			default:
				l.Kind = "point"
			}
			invalidate()
		})
		for i, a := range []struct {
			label        string
			v            *float64
			lo, hi, step float64
		}{{"Power", &l.Intensity, 0, 4, .15}, {"X", &l.Position.X, -10, 10, .5}, {"Y", &l.Position.Y, -10, 10, .5}, {"Z", &l.Position.Z, .5, 15, .5}} {
			a := a
			y := 312 + i*28
			txt(dc, x, y+5, fmt.Sprintf("%s %.2f", a.label, *a.v), 0xc5ced9, true)
			for j, d := range []float64{-1, 1} {
				d := d
				button(dc, x+144+j*46, y, 42, 25, []string{"-", "+"}[j], false, func() { *a.v = math.Max(a.lo, math.Min(a.hi, *a.v+d*a.step)); invalidate() })
			}
		}
	}
	txt(dc, x, 428, fmt.Sprintf("Material layers / %d", len(studio.MaterialLayers)), 0xc5ced9, true)
	button(dc, x, 449, 236, 28, "Add layer to selected object", false, func() {
		if len(studio.MaterialLayers) < 64 {
			studio.MaterialLayers = append(studio.MaterialLayers, MaterialLayer{"Finish", studioObject, true, .5, StudioMaterial{.2, .5, .7}})
			invalidate()
		}
	})
	if len(studio.MaterialLayers) > 0 {
		l := &studio.MaterialLayers[len(studio.MaterialLayers)-1]
		button(dc, x, 482, 114, 28, "Toggle top layer", l.Enabled, func() { l.Enabled = !l.Enabled; invalidate() })
		button(dc, x+120, 482, 116, 28, "Delete top", false, func() { studio.MaterialLayers = studio.MaterialLayers[:len(studio.MaterialLayers)-1]; invalidate() })
		txt(dc, x, 517, fmt.Sprintf("Top opacity %.2f / Object %d", l.Opacity, l.Object+1), 0xc5ced9, true)
		button(dc, x, 540, 114, 28, "Opacity -", false, func() { l.Opacity = math.Max(0, l.Opacity-.1); invalidate() })
		button(dc, x+120, 540, 116, 28, "Opacity +", false, func() { l.Opacity = math.Min(1, l.Opacity+.1); invalidate() })
		button(dc, x, 573, 236, 28, "Cycle finish preset", false, func() {
			if l.Value.Metallic > .8 {
				l.Value = StudioMaterial{.85, 0, .2}
			} else if l.Value.Roughness > .7 {
				l.Value = StudioMaterial{.2, .5, .7}
			} else {
				l.Value = StudioMaterial{.12, 1, .9}
			}
			invalidate()
		})
	}
}
