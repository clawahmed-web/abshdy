package main

import (
	"errors"
	"math"
)

// SceneGizmo18 is screen-space geometry for the selected scene object.
// Axis handles are used for move and uniform scale; circular rings are used for rotation.
type SceneGizmo18 struct {
	Origin Point
	Ends [3]Point
	Rings [3][]Point
	WorldLength float64
	Visible [3]bool
}

func SceneGizmoGeometry18(m Mesh, s StudioScene, c Camera, w, h, object, mode int, rest bool) (SceneGizmo18, error) {
	var out SceneGizmo18
	if w < 1 || h < 1 || !finite(c.Zoom) || c.Zoom <= 0 || mode < 0 || mode > 2 {
		return out, errors.New("Viewport unavailable for transform gizmo")
	}
	if rest {
		return out, errors.New("Rest view is inspection-only")
	}
	if e := s.Check(m); e != nil {
		return out, e
	}
	if len(s.Rig.Bones) > 0 {
		return out, errors.New("Rig-bound objects are locked until rig-aware transforms are available")
	}
	if object < 0 || object >= len(s.Objects) || s.Objects[object].Hidden {
		return out, errors.New("Select a visible object to transform")
	}
	groups := Shells(m)
	if object >= len(groups) || len(groups[object]) == 0 {
		return out, errors.New("Selected object has no geometry")
	}
	verts, e := TransformSceneVertices18(m, s)
	if e != nil {
		return out, e
	}
	used := make(map[int]bool)
	center := Vec{}
	for _, fi := range groups[object] {
		f := m.F[fi]
		for _, vi := range []int{f.A, f.B, f.C} {
			if !used[vi] {
				used[vi] = true
				center = center.add(verts[vi])
			}
		}
	}
	if len(used) == 0 {
		return out, errors.New("Selected object has no vertices")
	}
	center = center.mul(1 / float64(len(used)))
	out.Origin = project(center, c, w, h)
	if !validScenePixel18(w, h, out.Origin.X, out.Origin.Y) {
		return SceneGizmo18{}, errors.New("Selected object is outside the viewport; press F to frame it")
	}
	scale := float64(min(w, h)) * .36 * c.Zoom
	if !finite(scale) || scale < 1e-6 {
		return SceneGizmo18{}, errors.New("Viewport scale is invalid")
	}
	out.WorldLength = 78 / scale
	basis := [3][2]Vec{
		{{0, 1, 0}, {0, 0, 1}},
		{{0, 0, 1}, {1, 0, 0}},
		{{1, 0, 0}, {0, 1, 0}},
	}
	for axis := 0; axis < 3; axis++ {
		out.Ends[axis] = project(center.add(axisVector(axis).mul(out.WorldLength)), c, w, h)
		out.Visible[axis] = math.Hypot(out.Ends[axis].X-out.Origin.X, out.Ends[axis].Y-out.Origin.Y) >= 12
		ring := make([]Point, 49)
		for i := 0; i <= 48; i++ {
			a := 2 * math.Pi * float64(i) / 48
			v := center.add(basis[axis][0].mul(out.WorldLength*math.Cos(a))).add(basis[axis][1].mul(out.WorldLength*math.Sin(a)))
			ring[i] = project(v, c, w, h)
		}
		out.Rings[axis] = ring
		if mode == 1 {
			radius := 0.0
			for _, p := range ring {
				radius = math.Max(radius, math.Hypot(p.X-out.Origin.X, p.Y-out.Origin.Y))
			}
			out.Visible[axis] = radius >= 12
		}
	}
	return out, nil
}

// SceneGizmoHit18 returns the closest axis handle. Rotation uses projected rings;
// move and scale use the axis shafts.
func SceneGizmoHit18(g SceneGizmo18, mode int, x, y float64) (int, bool) {
	if mode < 0 || mode > 2 || !finite(x) || !finite(y) {
		return -1, false
	}
	best, chosen := 11.0, -1
	for axis := 0; axis < 3; axis++ {
		if !g.Visible[axis] {
			continue
		}
		if mode == 1 {
			ring := g.Rings[axis]
			for i := 0; i+1 < len(ring); i++ {
				d, _ := segmentDistance(x, y, ring[i], ring[i+1])
				if d < best {
					best, chosen = d, axis
				}
			}
		} else {
			d, t := segmentDistance(x, y, g.Origin, g.Ends[axis])
			if t >= .2 && d < best {
				best, chosen = d, axis
			}
		}
	}
	return chosen, chosen >= 0
}

type SceneGizmoDrag18 struct {
	Active bool
	Object, Mode, Axis int
	Before, Last ObjectTransform18
	Fingerprint uint64
	Origin Point
	StartX, StartY float64
	AxisX, AxisY float64
	WorldPerPixel float64
	StartAngle float64
}

func BeginSceneGizmoDrag18(m Mesh, s StudioScene, c Camera, w, h, object, mode int, x, y float64, rest bool) (SceneGizmoDrag18, error) {
	var d SceneGizmoDrag18
	g, e := SceneGizmoGeometry18(m, s, c, w, h, object, mode, rest)
	if e != nil {
		return d, e
	}
	axis, ok := SceneGizmoHit18(g, mode, x, y)
	if !ok {
		return d, errors.New("Drag an X, Y or Z gizmo handle")
	}
	delta := g.Ends[axis]
	d = SceneGizmoDrag18{
		Active: true, Object: object, Mode: mode, Axis: axis,
		Before: ObjectTransformAt18(s, object), Last: ObjectTransformAt18(s, object),
		Fingerprint: studioFingerprint(m, true), Origin: g.Origin,
		StartX: x, StartY: y,
		AxisX: delta.X-g.Origin.X, AxisY: delta.Y-g.Origin.Y,
		WorldPerPixel: g.WorldLength / math.Max(1, math.Hypot(delta.X-g.Origin.X, delta.Y-g.Origin.Y)),
	}
	if mode == 1 {
		d.StartAngle = math.Atan2(y-g.Origin.Y, x-g.Origin.X)
	}
	return d, nil
}

func UpdateSceneGizmoDrag18(m Mesh, s StudioScene, d *SceneGizmoDrag18, x, y float64) (StudioScene, error) {
	if d == nil || !d.Active || d.Object < 0 || d.Object >= len(s.Objects) {
		return s, errors.New("No active scene transform drag")
	}
	if d.Fingerprint != studioFingerprint(m, true) {
		return s, errors.New("Rest mesh changed during transform drag")
	}
	if ObjectTransformAt18(s, d.Object) != d.Last {
		return s, errors.New("Scene changed during transform drag")
	}
	if !finite(x) || !finite(y) {
		return s, errors.New("Invalid transform pointer")
	}
	t := d.Before
	a := axisVector(d.Axis)
	switch d.Mode {
	case 0, 2:
		den := d.AxisX*d.AxisX + d.AxisY*d.AxisY
		if den < 16 {
			return s, errors.New("Selected axis is edge-on; choose another handle")
		}
		pixels := ((x-d.StartX)*d.AxisX + (y-d.StartY)*d.AxisY) / den
		amount := pixels * math.Hypot(d.AxisX, d.AxisY) * d.WorldPerPixel
		if d.Mode == 0 {
			t.Move = t.Move.add(a.mul(amount))
		} else {
			t.Scale = math.Max(.01, math.Min(20, t.Scale*math.Exp(amount*.7)))
		}
	case 1:
		angle := math.Atan2(y-d.Origin.Y, x-d.Origin.X)
		delta := math.Mod(angle-d.StartAngle+3*math.Pi, 2*math.Pi) - math.Pi
		v := []*float64{&t.Rotate.X, &t.Rotate.Y, &t.Rotate.Z}[d.Axis]
		*v += delta * 180 / math.Pi
	default:
		return s, errors.New("Unknown transform mode")
	}
	out, e := SetObjectTransform18(m, s, t)
	if e != nil {
		return s, e
	}
	d.Last = t
	return out, nil
}

func CancelSceneGizmoDrag18(m Mesh, s StudioScene, d SceneGizmoDrag18) (StudioScene, error) {
	if !d.Active {
		return s, nil
	}
	if d.Fingerprint != studioFingerprint(m, true) {
		return s, errors.New("Rest mesh changed; cannot safely cancel transform")
	}
	return SetObjectTransform18(m, s, d.Before)
}
