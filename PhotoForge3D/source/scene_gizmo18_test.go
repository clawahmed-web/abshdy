package main

import (
	"math"
	"reflect"
	"testing"
)

func sceneGizmoFixture18(t *testing.T) (Mesh, StudioScene) {
	t.Helper()
	a, b := cube13(t, Vec{}), cube13(t, Vec{4, 0, 0})
	m, e := PasteRegion(a, RegionCopy{V: b.V, F: b.F}, Vec{}, 1, 0)
	if e != nil { t.Fatal(e) }
	m, e = UnwrapTriangleAtlas(m)
	if e != nil { t.Fatal(e) }
	return m, NewStudioScene(m)
}

func Test18SceneGizmoGeometryAndAxisHit(t *testing.T) {
	m, s := sceneGizmoFixture18(t)
	s, e := SetObjectTransform18(m, s, ObjectTransform18{Object: 1, Move: Vec{1, 0, 0}, Rotate: Vec{0, 15, 0}, Scale: 1.4})
	if e != nil { t.Fatal(e) }
	c := Camera{Yaw: 25, Pitch: 18, Zoom: .5, PanX: -200}
	for mode := 0; mode <= 2; mode++ {
		g, e := SceneGizmoGeometry18(m, s, c, 800, 600, 1, mode, false)
		if e != nil { t.Fatal(mode, e) }
		visible := 0
		for axis := 0; axis < 3; axis++ {
			if !g.Visible[axis] { continue }
			visible++
			var x, y float64
			if mode == 1 {
				r := g.Rings[axis]
				x, y = (r[7].X+r[8].X)/2, (r[7].Y+r[8].Y)/2
			} else {
				x = g.Origin.X + (g.Ends[axis].X-g.Origin.X)*.7
				y = g.Origin.Y + (g.Ends[axis].Y-g.Origin.Y)*.7
			}
			got, ok := SceneGizmoHit18(g, mode, x, y)
			if !ok || got != axis { t.Fatalf("mode %d axis %d hit %d/%v", mode, axis, got, ok) }
		}
		if visible == 0 { t.Fatal("all gizmo axes edge-on") }
	}
}

func Test18SceneGizmoDragMoveRotateScaleAndCancel(t *testing.T) {
	m, s := sceneGizmoFixture18(t)
	beforeMesh := m.Clone()
	c := Camera{Yaw: 25, Pitch: 18, Zoom: .5, PanX: -200}
	w, h := 800, 600
	for mode := 0; mode <= 2; mode++ {
		g, e := SceneGizmoGeometry18(m, s, c, w, h, 1, mode, false)
		if e != nil { t.Fatal(e) }
		axis := 0
		if !g.Visible[axis] { axis = 1 }
		var sx, sy, ex, ey float64
		if mode == 1 {
			r := g.Rings[axis]
			sx, sy = (r[7].X+r[8].X)/2, (r[7].Y+r[8].Y)/2
			ex, ey = r[10].X, r[10].Y
		} else {
			sx = g.Origin.X + (g.Ends[axis].X-g.Origin.X)*.7
			sy = g.Origin.Y + (g.Ends[axis].Y-g.Origin.Y)*.7
			ex, ey = sx+(g.Ends[axis].X-g.Origin.X)*.35, sy+(g.Ends[axis].Y-g.Origin.Y)*.35
		}
		d, e := BeginSceneGizmoDrag18(m, s, c, w, h, 1, mode, sx, sy, false)
		if e != nil { t.Fatal(mode, e) }
		out, e := UpdateSceneGizmoDrag18(m, s, &d, ex, ey)
		if e != nil { t.Fatal(mode, e) }
		if ObjectTransformAt18(out, 1) == ObjectTransformAt18(s, 1) { t.Fatalf("mode %d did not change transform", mode) }
		cancelled, e := CancelSceneGizmoDrag18(m, out, d)
		if e != nil || !reflect.DeepEqual(cancelled, s) { t.Fatalf("mode %d cancel failed: %v", mode, e) }
		if !reflect.DeepEqual(m, beforeMesh) { t.Fatal("drag changed rest geometry") }
	}
}

func Test18SceneGizmoDragCommitAndGuards(t *testing.T) {
	m, s := sceneGizmoFixture18(t)
	c := Camera{Yaw: 25, Pitch: 18, Zoom: .5, PanX: -200}
	g, e := SceneGizmoGeometry18(m, s, c, 800, 600, 1, 0, false)
	if e != nil { t.Fatal(e) }
	axis := 0
	if !g.Visible[axis] { axis = 1 }
	sx := g.Origin.X + (g.Ends[axis].X-g.Origin.X)*.7
	sy := g.Origin.Y + (g.Ends[axis].Y-g.Origin.Y)*.7
	d, e := BeginSceneGizmoDrag18(m, s, c, 800, 600, 1, 0, sx, sy, false)
	if e != nil { t.Fatal(e) }
	out, e := UpdateSceneGizmoDrag18(m, s, &d, sx+20, sy+10)
	if e != nil { t.Fatal(e) }
	out, e = UpdateSceneGizmoDrag18(m, out, &d, sx+30, sy+15)
	if e != nil { t.Fatal(e) }
	if d.Last == d.Before { t.Fatal("drag did not accumulate from its initial state") }
	var history TransformHistory18
	if e = history.Commit(m, out, d.Before, d.Last); e != nil { t.Fatal(e) }
	if n, r := history.Counts(); n != 1 || r != 0 { t.Fatal(n, r) }
	undone, e := history.Step(m, out, false)
	if e != nil || !reflect.DeepEqual(undone, s) { t.Fatal("drag undo failed", e) }
	redone, e := history.Step(m, undone, true)
	if e != nil || !reflect.DeepEqual(redone, out) { t.Fatal("drag redo failed", e) }
	if _, e = UpdateSceneGizmoDrag18(m, out, &d, math.NaN(), sy); e == nil { t.Fatal("invalid pointer accepted") }
	stale := m.Clone()
	stale.V[0].X += .01
	if _, e = UpdateSceneGizmoDrag18(stale, out, &d, sx+40, sy); e == nil { t.Fatal("stale mesh accepted") }
	if _, e = BeginSceneGizmoDrag18(m, s, c, 800, 600, 1, 0, sx, sy, true); e == nil { t.Fatal("rest view accepted") }
	hidden := s
	hidden.Objects = append([]StudioObject(nil), s.Objects...)
	hidden.Objects[1].Hidden = true
	if _, e = SceneGizmoGeometry18(m, hidden, c, 800, 600, 1, 0, false); e == nil { t.Fatal("hidden object accepted") }
	bones, e := AutoStudioBones(m)
	if e != nil { t.Fatal(e) }
	rigged := s
	rigged.Rig, e = BindStudioRig(m, bones)
	if e != nil { t.Fatal(e) }
	if _, e = SceneGizmoGeometry18(m, rigged, c, 800, 600, 1, 0, false); e == nil { t.Fatal("rig-bound scene accepted") }
}
