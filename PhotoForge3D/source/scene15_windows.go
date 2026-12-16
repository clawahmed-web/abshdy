//go:build windows

package main

import (
	"fmt"
	"math"
	"path/filepath"
	"time"
)

var studio StudioScene
var studioPage, studioObject, studioBone, studioOffset, studioAxis int
var studioPlaying, studioRename, studioAdd, studioHeadSet bool
var studioHead Vec
var studioStart time.Time
var studioStartFrame int
var studioName string
var studioShowBones = true

func stopStudio() { studioPlaying = false; u("KillTimer", hwnd, 15) }
func openStudio() {
	if busy || len(mesh.F) == 0 {
		setStatus("Generate or import a mesh first")
		return
	}
	setTool("object")
	panel = "studio15"
	photo = true
	wire = false
	if studio.Topology == 0 {
		studio = NewStudioScene(mesh)
	}
	invalidate()
}
func studioReady() bool { return studio.Topology != 0 && studio.Check(mesh) == nil }
func studioTick() {
	if !studioPlaying {
		return
	}
	if panel != "studio15" || busy || !studioReady() {
		stopStudio()
		return
	}
	studio.Frame = (studioStartFrame + int(time.Since(studioStart).Seconds()*float64(studio.FPS))) % (studio.End + 1)
	invalidate()
}
func studioChangeFrame(f int) { stopStudio(); studio.Frame = max(0, min(studio.End, f)); invalidate() }
func studioRigBind(b []StudioBone) {
	if busy {
		return
	}
	r, e := BindStudioRig(mesh, b)
	if e != nil {
		setStatus(e.Error())
		return
	}
	studio.Rig = r
	studioBone = max(0, min(studioBone, len(b)-1))
	studioAdd = false
	studioHeadSet = false
	setStatus("Skeleton bound; add rotation keys in Timeline")
}
func studioConfirmRig() bool {
	return len(studio.Rig.Keys) == 0 || u("MessageBoxW", hwnd, str("Rebinding replaces animation keys. Continue?"), str("Rig"), 0x24) == 6
}
func studioClick(x, y int) bool {
	if panel != "studio15" || !studioAdd || busy {
		return false
	}
	if !studioReady() {
		return true
	}
	id, p, hit := PickFace(mesh, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	_ = id
	if !hit {
		return true
	}
	if !studioHeadSet {
		studioHead = p
		studioHeadSet = true
		setStatus("Select bone tail on rest surface")
		return true
	}
	bones := append([]StudioBone(nil), studio.Rig.Bones...)
	parent := -1
	if len(bones) > 0 {
		parent = studioBone
	}
	bones = append(bones, StudioBone{fmt.Sprintf("Bone %d", len(bones)+1), parent, studioHead, p})
	studioRigBind(bones)
	studioBone = max(0, len(studio.Rig.Bones)-1)
	return true
}
func studioKey(delta float64) {
	if studio.Rig.Check(mesh) != nil {
		setStatus("Bind current rest mesh first")
		return
	}
	stopStudio()
	r := studio.Rig.Rotation(studioBone, studio.Frame)
	a := []*float64{&r.X, &r.Y, &r.Z}[studioAxis]
	*a = math.Max(-360, math.Min(360, *a+delta))
	if e := studio.Rig.SetKey(studioBone, studio.Frame, r); e != nil {
		setStatus(e.Error())
	} else {
		setStatus("Rotation key set")
	}
}
func studioSaveRender() {
	if busy || !studioReady() {
		return
	}
	stopStudio()
	p, _ := choose(true, "PNG image (*.png)|*.png", "png", "Render current frame")
	if p == "" {
		return
	}
	if filepath.Ext(p) == "" {
		p += ".png"
	}
	if e := StudioPNG(mesh, studio, camera, 1280, 960, p); e != nil {
		setStatus(e.Error())
	} else {
		setStatus("Saved 1280 x 960 studio render")
	}
}
func studioRenameChar(w uintptr) bool {
	if !studioRename {
		return false
	}
	switch w {
	case 13:
		if studioObject >= 0 && studioObject < len(studio.Objects) && studioName != "" {
			studio.Objects[studioObject].Name = studioName
		}
		studioRename = false
	case 27:
		studioRename = false
	case 8:
		r := []rune(studioName)
		if len(r) > 0 {
			studioName = string(r[:len(r)-1])
		}
	default:
		if w >= 32 && w < 127 && len(studioName) < 28 {
			studioName += string(rune(w))
		}
	}
	invalidate()
	return true
}
func studio15Panel(dc uintptr, x int) {
	for i, t := range []string{"Rig", "Anim", "Light", "Scene", "Pose", "FX", "More"} {
		i := i
		button(dc, x+i*34, 184, 32, 27, t, studioPage == i, func() { studioPage = i; poseTool = ""; studioAdd = false; studioRename = false; invalidate() })
	}
	if !studioReady() {
		txt(dc, x, 244, "Scene changed / not initialized", 0xf2b16b, true)
		button(dc, x, 260, 236, 28, "Rebuild scene mapping", false, func() {
			if u("MessageBoxW", hwnd, str("Reset object settings and rig for this mesh? Geometry and textures are unchanged."), str("Rebuild scene"), 0x24) == 6 {
				studio = NewStudioScene(mesh)
				studioObject = 0
				studioBone = 0
				studioOffset = 0
				invalidate()
			}
		})
		return
	}
	studioBone = max(0, min(studioBone, max(0, len(studio.Rig.Bones)-1)))
	studioObject = max(0, min(studioObject, max(0, len(studio.Objects)-1)))
	if studioPage != 6 { /* region tool inactive outside its page */
		regionMode17 = ""
	}
	switch studioPage {
	case 7:
		mapPanel17(dc, x)
	case 6:
		studio17Panel(dc, x)
	case 4:
		studio16PosePanel(dc, x)
	case 5:
		studio16FXPanel(dc, x)
	case 0:
		txt(dc, x, 223, fmt.Sprintf("Skeleton / %d bones", len(studio.Rig.Bones)), 0xdce5f2, false)
		button(dc, x, 250, 236, 28, "Auto bind 3-bone chain", false, func() {
			if !studioConfirmRig() {
				return
			}
			b, e := AutoStudioBones(mesh)
			if e != nil {
				setStatus(e.Error())
				return
			}
			studioRigBind(b)
		})
		button(dc, x, 284, 236, 28, "Add bone (2 surface clicks)", studioAdd, func() {
			if len(studio.Rig.Bones) >= 64 || !studioConfirmRig() {
				return
			}
			stopStudio()
			studioAdd = true
			studioHeadSet = false
			setStatus("Pick head then tail on rest mesh")
		})
		button(dc, x, 318, 236, 28, "Rebind existing skeleton", false, func() {
			if studioConfirmRig() {
				studioRigBind(studio.Rig.Bones)
			}
		})
		if len(studio.Rig.Bones) > 0 {
			txt(dc, x, 363, studio.Rig.Bones[studioBone].Name+fmt.Sprintf(" / Parent %d", studio.Rig.Bones[studioBone].Parent+1), 0xdce5f2, true)
			button(dc, x, 389, 114, 28, "Previous bone", false, func() { studioBone = max(0, studioBone-1); invalidate() })
			button(dc, x+120, 389, 116, 28, "Next bone", false, func() { studioBone = min(len(studio.Rig.Bones)-1, studioBone+1); invalidate() })
		}
		button(dc, x, 430, 236, 28, "Show skeleton", studioShowBones, func() { studioShowBones = !studioShowBones; invalidate() })
		button(dc, x, 466, 236, 28, "Clear rig and keys", false, func() {
			if studioConfirmRig() {
				studio.Rig = StudioRig{}
				invalidate()
			}
		})
		txt(dc, x, 512, "Two-nearest bone weights", 0xaab9ca, true)
		if studio.Rig.Check(mesh) != nil {
			txt(dc, x, 534, "Not bound / rest mesh changed", 0xf2b16b, true)
		} else {
			txt(dc, x, 534, "Bound to current rest mesh", 0xaab9ca, true)
		}
	case 1:
		txt(dc, x, 224, fmt.Sprintf("Frame %d / %d | %d FPS", studio.Frame, studio.End, studio.FPS), 0xdce5f2, false)
		if len(studio.Rig.Bones) > 0 {
			button(dc, x, 252, 236, 28, studio.Rig.Bones[studioBone].Name+" (next)", false, func() { studioBone = (studioBone + 1) % len(studio.Rig.Bones); invalidate() })
			for i, t := range []string{"X", "Y", "Z"} {
				i := i
				button(dc, x+i*80, 288, 76, 28, t, studioAxis == i, func() { studioAxis = i; invalidate() })
			}
			r := studio.Rig.Rotation(studioBone, studio.Frame)
			txt(dc, x, 325, fmt.Sprintf("Rotation %.0f / %.0f / %.0f", r.X, r.Y, r.Z), 0xc5ced9, true)
			button(dc, x, 350, 114, 28, "Rotate -15", false, func() { studioKey(-15) })
			button(dc, x+120, 350, 116, 28, "Rotate +15", false, func() { studioKey(15) })
			button(dc, x, 384, 236, 28, "Insert current key", false, func() { studioKey(0) })
			button(dc, x, 418, 236, 28, "Delete key at frame", false, func() {
				stopStudio()
				ks := studio.Rig.Keys[:0]
				for _, k := range studio.Rig.Keys {
					if k.Bone != studioBone || k.Frame != studio.Frame {
						ks = append(ks, k)
					}
				}
				studio.Rig.Keys = ks
				invalidate()
			})
		} else {
			txt(dc, x, 255, "Create and bind a rig first", 0xf2b16b, true)
		}
		button(dc, x, 458, 114, 28, "Duration -24", false, func() {
			stopStudio()
			studio.End = max(24, studio.End-24)
			studio.Frame = min(studio.Frame, studio.End)
			invalidate()
		})
		button(dc, x+120, 458, 116, 28, "Duration +24", false, func() { stopStudio(); studio.End = min(10000, studio.End+24); invalidate() })
		button(dc, x, 492, 114, 28, "FPS -6", false, func() { stopStudio(); studio.FPS = max(6, studio.FPS-6); invalidate() })
		button(dc, x+120, 492, 116, 28, "FPS +6", false, func() { stopStudio(); studio.FPS = min(60, studio.FPS+6); invalidate() })
		txt(dc, x, 535, fmt.Sprintf("%d rotation keys", len(studio.Rig.Keys)), 0xaab9ca, true)
	case 2:
		l := &studio.Light
		button(dc, x, 223, 236, 28, "Light: "+l.Kind, false, func() {
			switch l.Kind {
			case "directional":
				l.Kind = "point"
			case "point":
				l.Kind = "area"
			default:
				l.Kind = "directional"
			}
			invalidate()
		})
		vals := []struct {
			name         string
			v            *float64
			step, lo, hi float64
		}{{"Intensity", &l.Intensity, .15, 0, 4}, {"Ambient", &l.Ambient, .1, 0, 1}, {"Size", &l.Size, .2, 0, 4}, {"Light X", &l.Position.X, .5, -10, 10}, {"Light Y", &l.Position.Y, .5, -10, 10}, {"Light Z", &l.Position.Z, .5, .5, 15}}
		for i, a := range vals {
			a := a
			y := 258 + i*32
			txt(dc, x, y+5, fmt.Sprintf("%s %.2f", a.name, *a.v), 0xc5ced9, true)
			for j, d := range []float64{-1, 1} {
				d := d
				button(dc, x+144+j*46, y, 42, 27, []string{"-", "+"}[j], false, func() { *a.v = math.Max(a.lo, math.Min(a.hi, *a.v+d*a.step)); invalidate() })
			}
		}
		button(dc, x, 458, 236, 28, "Ground shadows", studio.Shadows, func() { studio.Shadows = !studio.Shadows; invalidate() })
		button(dc, x, 492, 236, 28, "Set camera from viewport", studio.CameraSet, func() { studio.Camera = camera; studio.CameraSet = true; invalidate() })
		button(dc, x, 526, 114, 28, "View camera", false, func() {
			if studio.CameraSet {
				camera = studio.Camera
				invalidate()
			}
		})
		button(dc, x+120, 526, 116, 28, "Clear camera", false, func() { studio.CameraSet = false; invalidate() })
		button(dc, x, 560, 236, 30, "Render frame PNG", false, studioSaveRender)
	case 3:
		txt(dc, x, 223, fmt.Sprintf("Objects / %d shells", len(studio.Objects)), 0xdce5f2, false)
		studioOffset = max(0, min(studioOffset, max(0, len(studio.Objects)-4)))
		for j := 0; j < 4 && j+studioOffset < len(studio.Objects); j++ {
			i := j + studioOffset
			o := studio.Objects[i]
			label := o.Name
			if o.Hidden {
				label = "[Hidden] " + label
			}
			button(dc, x, 251+j*30, 236, 27, label, studioObject == i, func() { studioObject = i; studioRename = false; invalidate() })
		}
		button(dc, x, 376, 114, 27, "Previous", false, func() { studioOffset = max(0, studioOffset-4); invalidate() })
		button(dc, x+120, 376, 116, 27, "Next", false, func() { studioOffset += 4; invalidate() })
		if len(studio.Objects) == 0 {
			return
		}
		o := &studio.Objects[studioObject]
		button(dc, x, 410, 114, 27, "Hide / Show", o.Hidden, func() { o.Hidden = !o.Hidden; invalidate() })
		button(dc, x+120, 410, 116, 27, "Rename", studioRename, func() { studioRename = true; studioName = ""; invalidate() })
		if studioRename {
			txt(dc, x, 443, "Name: "+studioName+"_", 0xf2b16b, true)
		} else {
			txt(dc, x, 443, "Material / "+o.Name, 0xc5ced9, true)
		}
		vals := []struct {
			name string
			v    *float64
		}{{"Roughness", &o.Material.Roughness}, {"Metallic", &o.Material.Metallic}, {"Specular", &o.Material.Specular}}
		for i, a := range vals {
			a := a
			y := 475 + i*32
			txt(dc, x, y+5, fmt.Sprintf("%s %.2f", a.name, *a.v), 0xc5ced9, true)
			for j, d := range []float64{-.1, .1} {
				d := d
				button(dc, x+144+j*46, y, 42, 27, []string{"-", "+"}[j], false, func() { *a.v = math.Max(0, math.Min(1, *a.v+d)); invalidate() })
			}
		}
		button(dc, x, 579, 236, 28, "Reset material", false, func() { o.Material = studioMaterial(); invalidate() })
	}
}
func studioTimeline(dc uintptr, vx, vy, vw, vh int) {
	y := vy + vh + 3
	fill(dc, R(vx, y, vw, 54), 0x20252d)
	button(dc, vx+4, y+3, 48, 25, "|<", false, func() { studioChangeFrame(0) })
	button(dc, vx+55, y+3, 48, 25, "-1", false, func() { studioChangeFrame(studio.Frame - 1) })
	button(dc, vx+106, y+3, 64, 25, map[bool]string{true: "Pause", false: "Play"}[studioPlaying], studioPlaying, func() {
		if !studioReady() {
			return
		}
		if studioPlaying {
			stopStudio()
		} else {
			studioStart = time.Now()
			studioStartFrame = studio.Frame
			studioPlaying = true
			u("SetTimer", hwnd, 15, uintptr(max(16, 1000/studio.FPS)), 0)
		}
		invalidate()
	})
	button(dc, vx+173, y+3, 48, 25, "+1", false, func() { studioChangeFrame(studio.Frame + 1) })
	txt(dc, vx+231, y+8, fmt.Sprintf("Frame %d / %d", studio.Frame, studio.End), 0xc5ced9, true)
	if studio.End < 1 {
		return
	}
	x := vx + 9
	span := max(1, vw-18)
	fill(dc, R(x, y+36, span, 10), 0x444d58)
	for _, f := range StudioKeyFrames(studio.Rig) {
		if f <= studio.End {
			fill(dc, R(x+f*span/studio.End, y+33, 3, 16), 0xeab15d)
		}
	}
	fill(dc, R(x+studio.Frame*span/studio.End, y+30, 3, 22), 0x70b5f5)
	for i := 0; i < max(1, span/10); i++ {
		j := i
		count := max(1, span/10)
		buttons = append(buttons, Button{R(x+j*10, y+30, 10, 24), "", func() {
			studioChangeFrame(int(math.Round(float64(j) * float64(studio.End) / float64(max(1, count-1)))))
		}, false})
	}
}
func studioOverlay(dc uintptr) {
	if !studioShowBones || !studioReady() || len(studio.Rig.Bones) == 0 {
		return
	}
	r := studio.Rig
	var ts []studioAffine
	if !studioAdd && !(studioPage == 4 && poseTool != "") && r.Check(mesh) == nil {
		ts = studioTransforms(r, studio.Frame)
	}
	for i, b := range r.Bones {
		a, z := b.Head, b.Tail
		if len(ts) > 0 {
			a = ts[i].point(a)
			z = ts[i].point(z)
		}
		p, q := vpPoint(a), vpPoint(z)
		cl := uint32(0x82b7ea)
		if i == studioBone {
			cl = 0xffb74c
		}
		line13(dc, p, q, cl, 3)
		fill(dc, R(int(p.X)-3, int(p.Y)-3, 7, 7), cl)
		fill(dc, R(int(q.X)-3, int(q.Y)-3, 7, 7), cl)
	}
	if studioAdd && studioHeadSet {
		p := vpPoint(studioHead)
		fill(dc, R(int(p.X)-4, int(p.Y)-4, 9, 9), 0xffb74c)
	}
}
