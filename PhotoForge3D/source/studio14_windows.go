//go:build windows

package main

import (
	"fmt"
	"sort"
)

var sceneOffset int
var sceneColor = RGB{185, 190, 203}

func islandEdit(u, v, s, r float64) {
	if busy {
		return
	}
	old := modelFace
	out, e := TransformUVIsland(mesh, old, u, v, s, r)
	modelApply(out, e, "UV island transformed")
	if e == nil {
		modelFace = old
		photo = true
		wire = false
		invalidate()
	}
}
func scene14Panel(dc uintptr, x int) {
	groups := Shells(mesh)
	sceneOffset = max(0, min(sceneOffset, max(0, len(groups)-5)))
	txt(dc, x, 281, fmt.Sprintf("Scene / %d connected shells", len(groups)), 0xdce5f2, false)
	for j := 0; j < 5 && sceneOffset+j < len(groups); j++ {
		i := sceneOffset + j
		ids := groups[i]
		sel := sort.SearchInts(ids, modelFace)
		on := sel < len(ids) && ids[sel] == modelFace
		button(dc, x, 308+j*30, 236, 27, fmt.Sprintf("Shell %d  |  %d faces", i+1, len(ids)), on, func() { modelFace = ids[0]; sceneColor = mesh.F[modelFace].Color; invalidate() })
	}
	button(dc, x, 465, 114, 27, "Previous", false, func() { sceneOffset = max(0, sceneOffset-5); invalidate() })
	button(dc, x+120, 465, 116, 27, "Next", false, func() { sceneOffset += 5; invalidate() })
	txt(dc, x, 506, "Base material / selected shell", 0xdce5f2, false)
	fill(dc, R(x+186, 530, 50, 30), uint32(sceneColor.R)<<16|uint32(sceneColor.G)<<8|uint32(sceneColor.B))
	for i, name := range []string{"R", "G", "B"} {
		i := i
		val := []uint8{sceneColor.R, sceneColor.G, sceneColor.B}[i]
		y := 530 + i*30
		txt(dc, x, y+5, fmt.Sprintf("%s %d", name, val), 0xc5ced9, true)
		for j, delta := range []int{-16, 16} {
			delta := delta
			button(dc, x+70+j*51, y, 46, 26, []string{"-", "+"}[j], false, func() {
				p := []*uint8{&sceneColor.R, &sceneColor.G, &sceneColor.B}[i]
				*p = uint8(max(0, min(255, int(*p)+delta)))
				invalidate()
			})
		}
	}
	button(dc, x, 632, 236, 28, "Apply shell solid color", false, func() {
		if busy {
			return
		}
		if len(mesh.Layers) > 0 {
			setStatus("Hide/remove photo layers to see solid color")
			return
		}
		if u("MessageBoxW", hwnd, str("Override this shell's base texture and mask its 3D material? Undo restores it."), str("Solid material"), 0x24) != 6 {
			return
		}
		old := modelFace
		out, e := SetShellColor(mesh, old, sceneColor)
		modelApply(out, e, "Shell color set")
		if e == nil {
			modelFace = old
			photo = true
			wire = false
			invalidate()
		}
	})
	button(dc, x, 666, 236, 28, "Part transforms / copy / delete", false, func() { modelPage = 3; invalidate() })
}
