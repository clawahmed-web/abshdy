//go:build windows

package main

import (
	"fmt"
	"math"
)

var modIndex int
var modPreview *Mesh

func cycleShell(delta int) {
	if busy || len(mesh.F) == 0 {
		return
	}
	groups := Shells(mesh)
	if len(groups) == 0 {
		return
	}
	at := -1
	for k, g := range groups {
		for _, id := range g {
			if id == modelFace {
				at = k
				break
			}
		}
	}
	at = (at + delta + len(groups)) % len(groups)
	modelFace = groups[at][0]
	setStatus(fmt.Sprintf("Shell %d / %d (%d faces)", at+1, len(groups), len(groups[at])))
}
func changeModifiers(s []Modifier) {
	if busy || len(mesh.F) == 0 {
		return
	}
	if e := ValidateModifiers(s); e != nil {
		setStatus(e.Error())
		return
	}
	saveUndo()
	mesh.Modifiers = s
	modIndex = max(0, min(modIndex, len(s)-1))
	setStatus("Stack changed. Preview or Apply.")
}
func editModifier(f func([]Modifier) []Modifier) {
	if busy || len(mesh.Modifiers) == 0 {
		return
	}
	modIndex = max(0, min(modIndex, len(mesh.Modifiers)-1))
	s := append([]Modifier(nil), mesh.Modifiers...)
	changeModifiers(f(s))
}
func addModifier(kind string, value float64) {
	s := append(append([]Modifier(nil), mesh.Modifiers...), Modifier{kind, true, value})
	changeModifiers(s)
	modIndex = max(0, len(mesh.Modifiers)-1)
}
func previewModifiers(apply bool) {
	if busy || len(mesh.Modifiers) == 0 {
		return
	}
	out, e := EvaluateModifiers(mesh)
	if e != nil {
		setStatus(e.Error())
		return
	}
	if apply {
		modelApply(out, nil, "Modifier stack applied. Undo available.")
		return
	}
	display, _, e := ComposeLayers(out)
	if e != nil {
		setStatus(e.Error())
		return
	}
	modPreview = &display
	setStatus(fmt.Sprintf("Preview only: %d faces; original unchanged", len(out.F)))
}
func modifiersPanel(dc uintptr, x int) {
	button(dc, x, 280, 76, 28, "+ Smooth", false, func() { addModifier("smooth", .25) })
	button(dc, x+80, 280, 76, 28, "+ Subdiv", false, func() { addModifier("subdivide", 1) })
	button(dc, x+160, 280, 76, 28, "+ Weld", false, func() { addModifier("weld", .001) })
	n := len(mesh.Modifiers)
	txt(dc, x, 317, fmt.Sprintf("Stack: %d / 12", n), 0xc5ced9, true)
	if n > 0 {
		modIndex = max(0, min(modIndex, n-1))
		m := mesh.Modifiers[modIndex]
		txt(dc, x, 340, fmt.Sprintf("%d: %s  %.4g", modIndex+1, m.Kind, m.Value), 0xf2b16b, true)
		button(dc, x, 361, 76, 27, "Previous", false, func() { modIndex = (modIndex + n - 1) % n; invalidate() })
		button(dc, x+80, 361, 76, 27, "Next", false, func() { modIndex = (modIndex + 1) % n; invalidate() })
		button(dc, x+160, 361, 76, 27, "Enabled", m.Enabled, func() {
			editModifier(func(s []Modifier) []Modifier { s[modIndex].Enabled = !s[modIndex].Enabled; return s })
		})
		button(dc, x, 393, 114, 27, "Value -", false, func() { modifierValue(-1) })
		button(dc, x+120, 393, 116, 27, "Value +", false, func() { modifierValue(1) })
		button(dc, x, 425, 76, 27, "Up", false, func() { reorderModifier(-1) })
		button(dc, x+80, 425, 76, 27, "Down", false, func() { reorderModifier(1) })
		button(dc, x+160, 425, 76, 27, "Remove", false, func() { editModifier(func(s []Modifier) []Modifier { return append(s[:modIndex], s[modIndex+1:]...) }) })
	}
	button(dc, x, 459, 114, 28, "Preview stack", modPreview != nil, func() { previewModifiers(false) })
	button(dc, x+120, 459, 116, 28, "Original", modPreview == nil, func() { modPreview = nil; invalidate() })
	button(dc, x, 493, 114, 28, "Apply all", false, func() { previewModifiers(true) })
	button(dc, x+120, 493, 116, 28, "Clear stack", false, func() { changeModifiers(nil) })
	txt(dc, x, 532, "Saved with project. Apply before export.", 0xaab9ca, true)
	txt(dc, x, 554, "Preview only; right drag to orbit.", 0xaab9ca, true)
}
func modifierValue(d float64) {
	editModifier(func(s []Modifier) []Modifier {
		m := &s[modIndex]
		switch m.Kind {
		case "smooth":
			m.Value = math.Max(0, math.Min(1, m.Value+.05*d))
		case "weld":
			m.Value = math.Max(1e-8, math.Min(.1, m.Value*math.Pow(1.5, d)))
		}
		return s
	})
}
func reorderModifier(d int) {
	editModifier(func(s []Modifier) []Modifier {
		j := modIndex + d
		if j >= 0 && j < len(s) {
			s[modIndex], s[j] = s[j], s[modIndex]
			modIndex = j
		}
		return s
	})
}
