package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"path/filepath"
)

// PaintRigWeight edits only the two-bone skin influences, never rest geometry.
func PaintRigWeight(m Mesh, r StudioRig, bone int, center Vec, radius, strength float64) (StudioRig, int, error) {
	if e := r.Check(m); e != nil {
		return r, 0, e
	}
	if bone < 0 || bone >= len(r.Bones) || !validStudioVec(center) || !finite(radius) || radius <= 0 || !finite(strength) || math.Abs(strength) > 1 {
		return r, 0, errors.New("Invalid weight brush")
	}
	out := r
	out.Weights = append([]StudioWeight(nil), r.Weights...)
	count := 0
	for i, v := range m.V {
		d := dist2(v, center) / (radius * radius)
		if d >= 1 {
			continue
		}
		w := r.Weights[i]
		amount := strength * (1 - d) * (1 - d)
		old := 0.
		other := w.A
		if w.A == bone {
			old = w.Weight
			other = w.B
			if w.B == bone {
				old = 1
				other = bone
			}
		} else if w.B == bone {
			old = 1 - w.Weight
		} else if w.Weight < .5 {
			other = w.B
		}
		if amount < 0 && old == 0 {
			continue
		}
		if other == bone {
			continue
		}
		q := math.Max(0, math.Min(1, old+amount))
		out.Weights[i] = StudioWeight{bone, other, q}
		count++
	}
	return out, count, out.Check(m)
}

// SolveRigIK uses bounded coordinate descent on a selected bone and its ancestors.
// Produces ordinary rotation keys; accepts only improving candidates.
func SolveRigIK(m Mesh, r StudioRig, bone, frame int, target Vec) (StudioRig, float64, error) {
	if e := r.Check(m); e != nil {
		return r, 0, e
	}
	if bone < 0 || bone >= len(r.Bones) || frame < 0 || frame > 10000 || !validStudioVec(target) {
		return r, 0, errors.New("Invalid IK target")
	}
	out := r
	out.Keys = append([]StudioKey(nil), r.Keys...)
	chain := []int{}
	for i := bone; i >= 0 && len(chain) < 8; i = r.Bones[i].Parent {
		chain = append(chain, i)
	}
	if len(out.Keys)+len(chain) > 20000 {
		return r, 0, errors.New("Keyframe limit")
	}
	trial := r
	trial.Keys = nil
	for i := range r.Bones {
		trial.Keys = append(trial.Keys, StudioKey{i, frame, r.Rotation(i, frame)})
	}
	score := func() float64 {
		ts := studioTransforms(trial, frame)
		return dist2(ts[bone].point(out.Bones[bone].Tail), target)
	}
	best := score()
	for _, step := range []float64{45, 22.5, 10, 5, 2, 1, .5} {
		for pass := 0; pass < 3; pass++ {
			// Coupled bend escapes the straight-chain stationary point.
			for k := 0; k+1 < len(chain); k++ {
				j, parent := chain[k], chain[k+1]
				for axis := 0; axis < 3; axis++ {
					a, b := trial.Rotation(j, frame), trial.Rotation(parent, frame)
					ca, cb := a, b
					for _, sign := range []float64{-1, 1} {
						q, p := a, b
						x := []*float64{&q.X, &q.Y, &q.Z}[axis]
						y := []*float64{&p.X, &p.Y, &p.Z}[axis]
						*x = math.Max(-360, math.Min(360, *x+sign*step))
						*y = math.Max(-360, math.Min(360, *y-sign*step/2))
						_ = trial.SetKey(j, frame, q)
						_ = trial.SetKey(parent, frame, p)
						if d := score(); d < best {
							best = d
							ca, cb = q, p
						}
					}
					_ = trial.SetKey(j, frame, ca)
					_ = trial.SetKey(parent, frame, cb)
				}
			}
			for _, j := range chain {
				for axis := 0; axis < 3; axis++ {
					base := trial.Rotation(j, frame)
					chosen := base
					for _, sign := range []float64{-1, 1} {
						q := base
						a := []*float64{&q.X, &q.Y, &q.Z}[axis]
						*a = math.Max(-360, math.Min(360, *a+sign*step))
						_ = trial.SetKey(j, frame, q)
						d := score()
						if d < best {
							best = d
							chosen = q
						}
					}
					_ = trial.SetKey(j, frame, chosen)
				}
			}
		}
		if best < 1e-8 {
			break
		}
	}
	for _, j := range chain {
		if e := out.SetKey(j, frame, trial.Rotation(j, frame)); e != nil {
			return r, 0, e
		}
	}
	return out, math.Sqrt(best), out.Check(m)
}

// MoveRigKey rejects a collision rather than overwriting the destination key.
func MoveRigKey(r StudioRig, bone, from, to int) (StudioRig, error) {
	if bone < 0 || bone >= len(r.Bones) || to < 0 || to > 10000 {
		return r, errors.New("Invalid key position")
	}
	out := r
	out.Keys = append([]StudioKey(nil), r.Keys...)
	id := -1
	for i, k := range r.Keys {
		if k.Bone != bone {
			continue
		}
		if k.Frame == from {
			id = i
		}
		if k.Frame == to && from != to {
			return r, errors.New("Destination already has a key")
		}
	}
	if id < 0 {
		return r, errors.New("No key at current frame")
	}
	out.Keys[id].Frame = to
	return out, nil
}

// ExportFrameSequence creates a new folder and never overwrites existing renders.
func ExportFrameSequence(m Mesh, s StudioScene, c Camera, parent string, start, end, step, w, h int, progress func(string)) (string, error) {
	if e := s.Check(m); e != nil {
		return "", e
	}
	if len(s.Rig.Bones) > 0 {
		if e := s.Rig.Check(m); e != nil {
			return "", e
		}
	}
	if start < 0 || end < start || end > s.End || step < 1 || (end-start)/step+1 > 240 || w < 64 || h < 64 || w > 1920 || h > 1920 {
		return "", errors.New("Invalid sequence; maximum 240 frames")
	}
	dir, e := os.MkdirTemp(parent, "PhotoForge-frames-")
	if e != nil {
		return "", e
	}
	for f := start; f <= end; f += step {
		s.Frame = f
		if progress != nil {
			progress(fmt.Sprintf("Rendering frame %d / %d", f, end))
		}
		if e = StudioPNG(m, s, c, w, h, filepath.Join(dir, fmt.Sprintf("frame_%05d.png", f))); e != nil {
			return dir, e
		}
	}
	e = os.WriteFile(filepath.Join(dir, "sequence.txt"), []byte(fmt.Sprintf("FPS: %d\nFrame step: %d\nStart: %d\nEnd: %d\n", s.FPS, step, start, end)), 0644)
	return dir, e
}
