package main

import (
	"errors"
	"strings"
)

type GenerationMethod18 struct {
	Mode, Label, Description, Detail string
}

func GenerationMethodInfo18(mode string) GenerationMethod18 {
	switch mode {
	case "project":
		return GenerationMethod18{"project", "Shape + photos", "Cloud shape + photo colors.", "Editable layers; recommended first try."}
	case "shape":
		return GenerationMethod18{"shape", "Shape only", "Cloud geometry only; no color pass.", "Paint colors after generation."}
	case "trellis":
		return GenerationMethod18{"trellis", "TRELLIS.2", "AI shape + texture from one image.", "Public GPU quota and queue apply."}
	case "color":
		return GenerationMethod18{"color", "Hunyuan 2.1", "Shape + 360-degree AI material.", "Remote 360s GPU limit may reject it."}
	case "local":
		return GenerationMethod18{"local", "Local preview", "Local lower-detail generation.", "No cloud upload; local setup required."}
	default:
		return GenerationMethod18{"project", "Shape + photos", "Cloud shape + photo colors.", "Editable layers; recommended first try."}
	}
}

func NextGenerationMode18(mode string) string {
	modes := []string{"project", "shape", "trellis", "color", "local"}
	for i, v := range modes {
		if v == mode {
			return modes[(i+1)%len(modes)]
		}
	}
	return modes[0]
}

func ToolShelfLabels18(advanced bool) []string {
	if advanced {
		return []string{"Orbit", "Move", "Rotate", "Scale", "Smooth", "Cut", "Grow", "Shrink", "Basic"}
	}
	return []string{"Orbit", "Move", "Rotate", "Scale", "More tools"}
}

func ToolHint18(tool, drag, brush string) string {
	switch tool {
	case "paint":
		return "Paint: choose a named color, then left-drag on the model | Right-drag: orbit"
	case "sculpt":
		return "Sculpt: left-drag applies the selected brush | Right-drag: orbit"
	}
	switch drag {
	case "move":
		return "Move: left-drag moves the model | Right-drag pans the view"
	case "rotate":
		return "Rotate: left-drag rotates the model | Right-drag pans the view"
	case "scale":
		return "Scale: left-drag resizes the model | Right-drag pans the view"
	default:
		return "Orbit: rotates the camera, not the model | Right-drag pans | Wheel zooms"
	}
}

func ModelPageHelp18(page int) string {
	switch page {
	case 0:
		return "Mesh: edit the selected surface."
	case 1:
		return "Add: copy a part or place a new shape."
	case 2:
		return "UV: adjust texture placement; geometry stays unchanged."
	case 3:
		return "Parts: move, resize, copy or delete a connected shell."
	case 4:
		return "Modifiers: preview and apply non-destructive edits."
	case 5:
		return "Gizmos: precision transforms and cutting tools."
	case 6:
		return "Scene: manage objects, visibility and framing."
	default:
		return "Select a tool to see its purpose."
	}
}

func ShouldFallbackToShape18(mode string, err error) bool {
	if err == nil || (mode != "color" && mode != "trellis") {
		return false
	}
	s := strings.ToLower(err.Error())
	return strings.Contains(s, "requested gpu duration") && strings.Contains(s, "maximum allowed")
}

func FriendlyAIError18(err error) string {
	if err == nil {
		return ""
	}
	s := strings.ToLower(err.Error())
	if (strings.Contains(s, "requested gpu duration") && strings.Contains(s, "maximum allowed")) || strings.Contains(s, "360s material request") {
		return "The public AI Space rejected its 360s GPU request. PhotoForge cannot override that remote limit. The app tried a shape-only retry; if it also failed, use Open cloud demo and import its GLB."
	}
	return err.Error()
}

var paletteNames18 = []string{"Red", "Yellow", "Green", "Blue", "Black", "White", "Brown", "Pink"}

func PaletteName18(index int) string {
	if index < 0 || index >= len(paletteNames18) {
		return "Color"
	}
	return paletteNames18[index]
}

// PaintAllFaces18 applies a flat base color without changing mesh geometry or UV coordinates.
// Existing visible photo/3D material layers remain above the base color.
func PaintAllFaces18(m *Mesh, c RGB) error {
	if m == nil || len(m.F) == 0 || len(m.V) < 3 {
		return errors.New("Generate or import a model before applying color")
	}
	if len(m.UV) != 0 && len(m.UV) != len(m.F) {
		return errors.New("Cannot apply color: UV data does not match the face count")
	}
	for _, f := range m.F {
		if f.A < 0 || f.B < 0 || f.C < 0 || f.A >= len(m.V) || f.B >= len(m.V) || f.C >= len(m.V) {
			return errors.New("Cannot apply color: invalid face indices")
		}
	}
	for i := range m.F {
		m.F[i].Color = c
	}
	for i := range m.UV {
		m.UV[i].Texture = -1
	}
	return nil
}

// HideColorOverlays18 hides visible overlays without deleting them so base face paint is visible.
func HideColorOverlays18(m *Mesh) bool {
	if m == nil {
		return false
	}
	changed := false
	if m.Surface != nil && m.Surface.Visible {
		m.Surface.Visible = false
		changed = true
	}
	for i := range m.Layers {
		if m.Layers[i].Visible {
			m.Layers[i].Visible = false
			changed = true
		}
	}
	return changed
}
