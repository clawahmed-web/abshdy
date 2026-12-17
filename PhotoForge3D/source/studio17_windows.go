//go:build windows

package main

import (
	"encoding/json"
	"fmt"
	"math"
	"os"
	"os/exec"
	"path/filepath"
)

var recoveryHash17 [32]byte
var recoveryOn17 = true
var regionIndex17, regionPreset17 int
var regionMode17 string
var regionRadius17 = .2

func recoveryDir17() string {
	p, e := os.UserConfigDir()
	if e != nil {
		return ""
	}
	return filepath.Join(p, "PhotoForge3D", "Recovery")
}
func autosave17() {
	if !recoveryOn17 || busy || dragging || len(mesh.F) == 0 {
		return
	}
	d := recoveryDir17()
	if d == "" {
		return
	}
	h, e := SaveRecovery17(d, Project{mesh, refs, camera, resolution, studio}, recoveryHash17)
	if e != nil {
		setStatus("Autosave: " + e.Error())
		return
	}
	recoveryHash17 = h
}
func restore17() {
	if busy {
		return
	}
	d := recoveryDir17()
	if d == "" {
		setStatus("Recovery folder unavailable")
		return
	}
	p, e := LoadRecovery17(d)
	if e != nil {
		setStatus("No valid recovery snapshot: " + e.Error())
		return
	}
	if u("MessageBoxW", hwnd, str("Restore saved recovery snapshot? Current unsaved edits will be replaced."), str("Recovery"), 0x24) != 6 {
		return
	}
	applyProject17(p)
	setStatus("Recovery restored")
}
func regionClick17(x, y int) bool {
	if panel != "studio15" || studioPage != 6 || regionMode17 == "" || busy || !studioReady() {
		return false
	}
	if len(studio.ObjectTransforms)>0 {setStatus("Reset object transforms before painting region masks");return true}
	if len(studio.Regions) == 0 {
		return true
	}
	regionIndex17 = max(0, min(regionIndex17, len(studio.Regions)-1))
	f, p, ok := PickFace(mesh, camera, int(viewport.R-viewport.L), int(viewport.B-viewport.T), float64(x-int(viewport.L)), float64(y-int(viewport.T)))
	if !ok {
		return true
	}
	r, e := RegionBrush17(mesh, studio.Regions[regionIndex17], f, p, regionRadius17, regionMode17 == "add")
	if e != nil {
		setStatus(e.Error())
		return true
	}
	studio.Regions[regionIndex17] = r
	invalidate()
	return true
}
func studio17Panel(dc uintptr, x int) {
	names := []string{"Hair", "Skin", "Clothes", "Shoes", "Accessory", "Custom"}
	cols := []RGB{{60, 36, 25}, {210, 157, 123}, {50, 100, 180}, {45, 45, 50}, {230, 190, 80}, {110, 150, 190}}
	button(dc, x, 222, 236, 27, "PBR maps / GLB export", false, func() { studioPage = 7; regionMode17 = ""; invalidate() })
	txt(dc, x, 257, "Manual region layers", 0xc5ced9, true)
	button(dc, x, 278, 114, 26, names[regionPreset17], false, func() { regionPreset17 = (regionPreset17 + 1) % len(names); invalidate() })
	button(dc, x+120, 278, 116, 26, "Add region", false, func() {
		if len(studio.Regions) < 32 {
			studio.Regions = append(studio.Regions, Region17{names[regionPreset17], cols[regionPreset17], true, make([]bool, len(mesh.F))})
			regionIndex17 = len(studio.Regions) - 1
			invalidate()
		}
	})
	if len(studio.Regions) > 0 {
		regionIndex17 = max(0, min(regionIndex17, len(studio.Regions)-1))
		r := &studio.Regions[regionIndex17]
		button(dc, x, 309, 236, 26, fmt.Sprintf("%d/%d %s (next)", regionIndex17+1, len(studio.Regions), r.Name), false, func() { regionIndex17 = (regionIndex17 + 1) % len(studio.Regions); invalidate() })
		button(dc, x, 340, 74, 26, "Paint", regionMode17 == "add", func() { stopStudio(); regionMode17 = "add"; invalidate() })
		button(dc, x+80, 340, 74, 26, "Erase", regionMode17 == "erase", func() { stopStudio(); regionMode17 = "erase"; invalidate() })
		button(dc, x+160, 340, 76, 26, "Orbit", regionMode17 == "", func() { regionMode17 = ""; invalidate() })
		button(dc, x, 371, 114, 26, "Show / hide", r.Enabled, func() { r.Enabled = !r.Enabled; invalidate() })
		button(dc, x+120, 371, 116, 26, "Delete layer", false, func() {
			studio.Regions = append(studio.Regions[:regionIndex17], studio.Regions[regionIndex17+1:]...)
			invalidate()
		})
		txt(dc, x, 401, fmt.Sprintf("Brush %.2f", regionRadius17), 0xc5ced9, true)
		button(dc, x+120, 398, 56, 25, "R -", false, func() { regionRadius17 = math.Max(.02, regionRadius17*.8); invalidate() })
		button(dc, x+180, 398, 56, 25, "R +", false, func() { regionRadius17 = math.Min(2, regionRadius17*1.25); invalidate() })
		for i, v := range []*uint8{&r.Color.R, &r.Color.G, &r.Color.B} {
			v := v
			y := 431 + i*27
			txt(dc, x, y+4, fmt.Sprintf("%s %d", []string{"R", "G", "B"}[i], *v), 0xc5ced9, true)
			button(dc, x+120, y, 56, 24, "-", false, func() { *v = uint8(max(0, int(*v)-15)); invalidate() })
			button(dc, x+180, y, 56, 24, "+", false, func() { *v = uint8(min(255, int(*v)+15)); invalidate() })
		}
	}
	button(dc, x, 516, 114, 27, "Joint limit +/-90", false, func() {
		if studio.Rig.Check(mesh) != nil {
			return
		}
		ls := studio.Rig.Limits
		for i, l := range ls {
			if l.Bone == studioBone {
				studio.Rig.Limits = append(ls[:i], ls[i+1:]...)
				setStatus("Joint limit removed")
				return
			}
		}
		studio.Rig.Limits = append(ls, JointLimit17{studioBone, Vec{-90, -90, -90}, Vec{90, 90, 90}})
		setStatus("Joint limit enabled on selected bone")
	})
	button(dc, x+120, 516, 116, 27, "Export rig GLB", false, func() {
		if busy {
			return
		}
		p, _ := choose(true, "Animated GLB (*.glb)|*.glb", "glb", "Export rig animation")
		if p == "" {
			return
		}
		if e := ExportRigGLB17(mesh, studio, p); e != nil {
			setStatus(e.Error())
		} else {
			setStatus("Animated skeletal GLB saved")
		}
	})
	button(dc, x, 550, 236, 27, "Export MP4 (FFmpeg)", false, func() {
		if busy {
			return
		}
		ff, e := exec.LookPath("ffmpeg")
		if e != nil {
			ff, _ = choose(false, "FFmpeg (*.exe)|*.exe", "exe", "Choose FFmpeg executable")
		}
		if ff == "" {
			return
		}
		p, _ := choose(true, "MP4 video (*.mp4)|*.mp4", "mp4", "Export animation video")
		if p == "" {
			return
		}
		stopStudio()
		m, s, c := mesh.Clone(), studio, camera
		raw, e := json.Marshal(s)
		if e != nil {
			setStatus(e.Error())
			return
		}
		if e = json.Unmarshal(raw, &s); e != nil {
			setStatus(e.Error())
			return
		}
		busy = true
		setStatus("Rendering MP4...")
		go func() {
			e := ExportMP417(m, s, c, ff, p)
			msg := "MP4 saved: " + p
			if e != nil {
				msg = e.Error()
			}
			sequenceDone <- msg
			u("PostMessageW", hwnd, 0x8003, 0, 0)
		}()
	})
	button(dc, x, 584, 114, 27, "Autosave", recoveryOn17, func() { recoveryOn17 = !recoveryOn17; invalidate() })
	button(dc, x+120, 584, 116, 27, "Recover", false, restore17)
	button(dc, x, 616, 114, 27, "Auto colors", false, func() {
		if busy || !studioReady() {
			return
		}
		space := min(8, 32-len(studio.Regions))
		if space < 1 {
			setStatus("Delete a region before grouping colors")
			return
		}
		stopStudio()
		regions, e := AutoColorRegions18(mesh, space)
		if e != nil {
			setStatus(e.Error())
			return
		}
		regionIndex17 = len(studio.Regions)
		studio.Regions = append(studio.Regions, regions...)
		regionMode17 = ""
		setStatus(fmt.Sprintf("Added %d hidden color regions; original texture retained", len(regions)))
		invalidate()
	})
	button(dc, x+120, 616, 116, 27, "AI human masks", false, startSemantic18)
}

var mapIndex17 int

func mapPanel17(dc uintptr, x int) {
	button(dc, x, 224, 236, 28, "Back to regions / export", false, func() { studioPage = 6; invalidate() })
	m, _, e := ComposeLayers(mesh)
	if e != nil || len(m.Textures) == 0 {
		txt(dc, x, 270, "Apply or unwrap texture first", 0xf2b16b, true)
		return
	}
	mapIndex17 = max(0, min(mapIndex17, len(m.Textures)-1))
	button(dc, x, 268, 236, 28, fmt.Sprintf("Base UV texture %d/%d (next)", mapIndex17+1, len(m.Textures)), false, func() { mapIndex17 = (mapIndex17 + 1) % len(m.Textures); invalidate() })
	for i, normal := range []bool{true, false} {
		normal := normal
		label := []string{"Import normal map", "Import roughness G / metallic B"}[i]
		button(dc, x, 310+i*38, 236, 30, label, false, func() {
			if busy {
				return
			}
			p, _ := choose(false, "Image (*.png;*.jpg)|*.png;*.jpg", "png", "Choose UV-aligned material map")
			if p == "" {
				return
			}
			b, e := ReadMap17(p)
			if e != nil {
				setStatus(e.Error())
				return
			}
			s, e := PutMap17(studio, m.Textures[mapIndex17], normal, b)
			if e != nil {
				setStatus(e.Error())
				return
			}
			studio = s
			setStatus("PBR map attached for animated GLB export")
		})
	}
	txt(dc, x, 410, fmt.Sprintf("Map bindings: %d", len(studio.PBRMaps)), 0xc5ced9, true)
	button(dc, x, 438, 236, 28, "Clear all map bindings", false, func() { studio.PBRMaps = nil; invalidate() })
	txt(dc, x, 480, "Export maps only (not viewport)", 0xf2b16b, true)
}
