package main

import (
	"crypto/sha256"
	"encoding/json"
	"errors"
	"math"
	"os"
	"path/filepath"
)

// Named regions are manual face masks, not automatically segmented body parts.
type Region17 struct {
	Name    string
	Color   RGB
	Enabled bool
	Mask    []bool
}
type JointLimit17 struct {
	Bone     int
	Min, Max Vec
}

func CheckRegions17(s StudioScene, m Mesh) error {
	if len(s.Regions) > 32 {
		return errors.New("Region limit 32")
	}
	for _, r := range s.Regions {
		if len(r.Mask) != len(m.F) || len(r.Name) > 128 {
			return errors.New("Invalid region mask")
		}
	}
	return nil
}
func RegionBrush17(m Mesh, r Region17, face int, center Vec, radius float64, add bool) (Region17, error) {
	if len(r.Mask) != len(m.F) || face < 0 || face >= len(m.F) || !validStudioVec(center) || !finite(radius) || radius <= 0 {
		return r, errors.New("Invalid region brush")
	}
	r.Mask = append([]bool(nil), r.Mask...)
	n := faceNormal(m, m.F[face])
	for i, f := range m.F {
		p := m.V[f.A].add(m.V[f.B]).add(m.V[f.C]).mul(1. / 3)
		if i == face || (dist2(center, p) <= radius*radius && faceNormal(m, f).dot(n) > .2) {
			r.Mask[i] = add
		}
	}
	return r, nil
}
func ApplyRegions17(m Mesh, regions []Region17) Mesh {
	out := m.Clone()
	for _, r := range regions {
		if !r.Enabled || len(r.Mask) != len(out.F) {
			continue
		}
		for i, on := range r.Mask {
			if on {
				out.F[i].Color = r.Color
				if len(out.UV) == len(out.F) {
					out.UV[i].Texture = -1
				}
			}
		}
	}
	return out
}
func CheckLimits17(r StudioRig) error {
	seen := map[int]bool{}
	for _, l := range r.Limits {
		if l.Bone < 0 || l.Bone >= len(r.Bones) || seen[l.Bone] || !validStudioVec(l.Min) || !validStudioVec(l.Max) || l.Min.X > l.Max.X || l.Min.Y > l.Max.Y || l.Min.Z > l.Max.Z {
			return errors.New("Invalid joint limits")
		}
		seen[l.Bone] = true
	}
	return nil
}
func LimitRotation17(r StudioRig, bone int, v Vec) Vec {
	for _, l := range r.Limits {
		if l.Bone == bone {
			c := func(x, a, b float64) float64 { return math.Max(a, math.Min(b, x)) }
			return Vec{c(v.X, l.Min.X, l.Max.X), c(v.Y, l.Min.Y, l.Max.Y), c(v.Z, l.Min.Z, l.Max.Z)}
		}
	}
	return v
}

// Project is shared by manual save and recovery, preserving the existing format.
type Project struct {
	Mesh       Mesh
	References []Ref
	Camera     Camera
	Resolution int
	Studio     StudioScene `json:",omitempty"`
}

func ValidateProject17(p Project) error {
	if p.Resolution < 12 || p.Resolution > 160 || !finite(p.Camera.Zoom) || p.Camera.Zoom < .1 || !finite(p.Camera.Yaw) || !finite(p.Camera.Pitch) || !finite(p.Camera.PanX) || !finite(p.Camera.PanY) {
		return errors.New("Invalid project camera/resolution")
	}
	if len(p.Mesh.F) > 0 {
		if e := validateAI(p.Mesh); e != nil {
			return e
		}
	}
	for _, r := range p.References {
		if r.W <= 0 || r.H <= 0 || r.W > 2048 || r.H > 2048 || len(r.Mask) != r.W*r.H || len(r.Pixels) != r.W*r.H {
			return errors.New("Invalid reference image")
		}
	}
	return nil
}

const recoveryLimit17 = 256 << 20

func AtomicProject17(path string, b []byte) error {
	if len(b) > recoveryLimit17 {
		return errors.New("Project exceeds 256 MiB recovery limit")
	}
	if e := os.MkdirAll(filepath.Dir(path), 0700); e != nil {
		return e
	}
	f, e := os.CreateTemp(filepath.Dir(path), ".pf3d-*")
	if e != nil {
		return e
	}
	defer os.Remove(f.Name())
	if _, e = f.Write(b); e == nil {
		e = f.Sync()
	}
	ce := f.Close()
	if e != nil {
		return e
	}
	if ce != nil {
		return ce
	}
	return os.Rename(f.Name(), path)
}
func ReadProject17(path string) (Project, error) {
	var p Project
	st, e := os.Stat(path)
	if e != nil {
		return p, e
	}
	if st.Size() > recoveryLimit17 {
		return p, errors.New("Recovery exceeds size limit")
	}
	b, e := os.ReadFile(path)
	if e != nil {
		return p, e
	}
	if e = json.Unmarshal(b, &p); e != nil {
		return p, e
	}
	return p, ValidateProject17(p)
}
func SaveRecovery17(dir string, p Project, previous [32]byte) ([32]byte, error) {
	if e := ValidateProject17(p); e != nil {
		return previous, e
	}
	b, e := json.Marshal(p)
	if e != nil {
		return previous, e
	}
	h := sha256.Sum256(b)
	if h == previous {
		return h, nil
	}
	path := filepath.Join(dir, "latest.pf3d")
	if old, e := os.ReadFile(path); e == nil && len(old) <= recoveryLimit17 {
		var prior Project
		if json.Unmarshal(old, &prior) == nil && ValidateProject17(prior) == nil {
			if e = AtomicProject17(filepath.Join(dir, "previous.pf3d"), old); e != nil {
				return previous, e
			}
		}
	}
	if e = AtomicProject17(path, b); e != nil {
		return previous, e
	}
	return h, nil
}
func LoadRecovery17(dir string) (Project, error) {
	p, e := ReadProject17(filepath.Join(dir, "latest.pf3d"))
	if e == nil {
		return p, nil
	}
	return ReadProject17(filepath.Join(dir, "previous.pf3d"))
}
