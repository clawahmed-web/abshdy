package main

import (
	"encoding/json"
	"fmt"
)

// ColorAudit18 reports observed surface coverage, not reference-image accuracy.
type ViewColorAudit18 struct {
	View                                                                         string
	VisibleFaces, VisiblePixels, TexturedPixels, FlatColorPixels, NearGrayPixels int
}
type ColorAuditReport18 struct {
	Faces, ObservedFaces, UnobservedFaces int
	Views                                 []ViewColorAudit18
	Note                                  string
}

func ColorAudit18(m Mesh) (ColorAuditReport18, error) {
	var report ColorAuditReport18
	base, e := semanticMesh18(m)
	if e != nil {
		return report, e
	}
	report.Faces = len(base.F)
	report.Note = "Four orthographic views of existing materials. Gray can be intentional; texture coverage does not prove neural color accuracy. Unobserved faces may be top, bottom, occluded or subpixel."
	observed := make([]bool, len(base.F))
	const size = 384
	for j, name := range []string{"Front", "Right", "Back", "Left"} {
		c := Camera{Yaw: float64(j * 90), Zoom: 1.2}
		ids := FaceIDs18(base, c, size, size)
		pixels := Render(base, c, size, size, false, true, false, -1)
		a := ViewColorAudit18{View: name}
		seen := make([]bool, len(base.F))
		for k, id := range ids {
			if id < 0 {
				continue
			}
			a.VisiblePixels++
			if !seen[id] {
				seen[id] = true
				a.VisibleFaces++
			}
			observed[id] = true
			if len(base.UV) == len(base.F) && base.UV[id].Texture >= 0 {
				a.TexturedPixels++
			} else {
				a.FlatColorPixels++
			}
			p := pixels[k]
			r, g, b := int(p>>16&255), int(p>>8&255), int(p&255)
			if max(r, g, b)-min(r, g, b) < 8 {
				a.NearGrayPixels++
			}
		}
		report.Views = append(report.Views, a)
	}
	for _, v := range observed {
		if v {
			report.ObservedFaces++
		}
	}
	report.UnobservedFaces = report.Faces - report.ObservedFaces
	return report, nil
}
func SaveColorAudit18(m Mesh, path string) error {
	a, e := ColorAudit18(m)
	if e != nil {
		return e
	}
	b, e := json.MarshalIndent(a, "", "  ")
	if e != nil {
		return e
	}
	if e = AtomicProject17(path, append(b, '\n')); e != nil {
		return fmt.Errorf("Save color audit: %w", e)
	}
	return nil
}
