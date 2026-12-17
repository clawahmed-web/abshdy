package main

import (
	"errors"
	"math"
	"strings"
	"unicode"
)

// Stable indices refer to scene objects, not rows in a filtered list.
func OutlinerMatches18(objects []StudioObject, query string, filter int) []int {
	query = strings.ToLower(strings.TrimSpace(query))
	var ids []int
	for i, o := range objects {
		if (filter == 1 && o.Hidden) || (filter == 2 && !o.Hidden) {
			continue
		}
		if strings.Contains(strings.ToLower(o.Name), query) {
			ids = append(ids, i)
		}
	}
	return ids
}

func OutlinerSelection18(ids []int, selected, rows int) (int, int) {
	if len(ids) == 0 || rows < 1 {
		return -1, 0
	}
	for i, id := range ids {
		if id == selected {
			return id, i / rows * rows
		}
	}
	return ids[0], 0
}

func OutlinerStep18(ids []int, selected, delta, rows int) (int, int) {
	if len(ids) == 0 || rows < 1 {
		return -1, 0
	}
	pos := 0
	for i, id := range ids {
		if id == selected {
			pos = i
			break
		}
	}
	pos = max(0, min(len(ids)-1, pos+delta))
	return ids[pos], pos / rows * rows
}

func OutlinerVisibility18(objects []StudioObject, selected int, action string) ([]StudioObject, error) {
	if action != "show-all" && (selected < 0 || selected >= len(objects)) {
		return nil, errors.New("Select a matching object first")
	}
	out := append([]StudioObject(nil), objects...)
	switch action {
	case "toggle":
		out[selected].Hidden = !out[selected].Hidden
	case "isolate":
		for i := range out {
			out[i].Hidden = i != selected
		}
	case "show-all":
		for i := range out {
			out[i].Hidden = false
		}
	default:
		return nil, errors.New("Unknown visibility action")
	}
	return out, nil
}

func OutlinerName18(name string) (string, error) {
	name = strings.TrimSpace(name)
	if len([]rune(name)) == 0 || len([]rune(name)) > 28 {
		return "", errors.New("Object name must contain 1–28 characters")
	}
	for _, r := range name {
		if unicode.IsControl(r) {
			return "", errors.New("Object name contains control characters")
		}
	}
	return name, nil
}

// Frame the posed object without modifying the project geometry.
func FrameObject18(m Mesh, s StudioScene, id int, c Camera, w, h int) (Camera, error) {
	if w < 1 || h < 1 || !finite(c.Yaw) || !finite(c.Pitch) {
		return c, errors.New("Viewport unavailable")
	}
	if e := s.Check(m); e != nil {
		return c, e
	}
	if id < 0 || id >= len(s.Objects) || s.Objects[id].Hidden {
		return c, errors.New("Select a visible object to frame")
	}
	groups := Shells(m)
	verts, e := TransformSceneVertices18(m,s)
	if e!=nil{return c,e}
	if len(s.Rig.Bones) > 0 && s.Rig.Check(m) == nil {
		p, e := PoseStudio(m, s.Rig, s.Frame)
		if e != nil {
			return c, e
		}
		verts = p.V
	}
	r, u, _ := basis(c.Yaw, c.Pitch)
	minX, maxX, minY, maxY := math.Inf(1), math.Inf(-1), math.Inf(1), math.Inf(-1)
	for _, fi := range groups[id] {
		f := m.F[fi]
		for _, vi := range []int{f.A, f.B, f.C} {
			x, y := verts[vi].dot(r), verts[vi].dot(u)
			minX, maxX = math.Min(minX, x), math.Max(maxX, x)
			minY, maxY = math.Min(minY, y), math.Max(maxY, y)
		}
	}
	base := float64(min(w, h)) * .36
	zoom := math.Min(.78*float64(w)/math.Max(1e-6, maxX-minX), .78*float64(h)/math.Max(1e-6, maxY-minY)) / base
	c.Zoom = math.Max(.15, math.Min(12, zoom))
	scale := base * c.Zoom
	c.PanX = -(minX + maxX) * .5 * scale
	c.PanY = (minY + maxY) * .5 * scale
	return c, nil
}
