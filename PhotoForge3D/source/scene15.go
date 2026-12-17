package main

import (
	"encoding/binary"
	"errors"
	"hash/fnv"
	"math"
	"sort"
)

type StudioMaterial struct{ Roughness, Metallic, Specular float64 }
type StudioObject struct {
	Name     string
	Hidden   bool
	Material StudioMaterial
}
type StudioLight struct {
	Kind                     string
	Position                 Vec
	Intensity, Ambient, Size float64
}
type StudioBone struct {
	Name       string
	Parent     int
	Head, Tail Vec
}
type StudioWeight struct {
	A, B   int
	Weight float64
}
type StudioKey struct {
	Bone, Frame int
	Rotation    Vec
}
type StudioRig struct {
	Rest    uint64
	Bones   []StudioBone
	Weights []StudioWeight
	Limits  []JointLimit17 `json:",omitempty"`
	Keys    []StudioKey
}
type StudioScene struct {
	PBRMaps            []PBRMap17 `json:",omitempty"`
	Topology           uint64
	Objects            []StudioObject
	Light              StudioLight
	Rig                StudioRig
	Frame, End, FPS    int
	Camera             Camera
	CameraSet, Shadows bool
	MaterialLayers     []MaterialLayer `json:",omitempty"`
	ExtraLights        []StudioLight   `json:",omitempty"`
	Regions            []Region17      `json:",omitempty"`
	ObjectTransforms []ObjectTransform18 `json:",omitempty"`
}

func studioMaterial() StudioMaterial { return StudioMaterial{.55, 0, .35} }
func studioFingerprint(m Mesh, rest bool) uint64 {
	h := fnv.New64a()
	var b [8]byte
	put := func(v uint64) { binary.LittleEndian.PutUint64(b[:], v); h.Write(b[:]) }
	put(uint64(len(m.V)))
	put(uint64(len(m.F)))
	for _, f := range m.F {
		put(uint64(f.A))
		put(uint64(f.B))
		put(uint64(f.C))
	}
	if rest {
		for _, v := range m.V {
			put(math.Float64bits(v.X))
			put(math.Float64bits(v.Y))
			put(math.Float64bits(v.Z))
		}
	}
	return h.Sum64()
}
func NewStudioScene(m Mesh) StudioScene {
	s := StudioScene{Topology: studioFingerprint(m, false), Light: StudioLight{"directional", Vec{-3, -4, 6}, 1, .35, .5}, End: 120, FPS: 24, Shadows: true}
	for i := range Shells(m) {
		s.Objects = append(s.Objects, StudioObject{Name: "Object " + studioNumber(i+1), Material: studioMaterial()})
	}
	return s
}
func studioNumber(n int) string {
	if n < 10 {
		return string(rune('0' + n))
	}
	return studioNumber(n/10) + studioNumber(n%10)
}
func validStudioVec(v Vec) bool {
	return finite(v.X) && finite(v.Y) && finite(v.Z) && math.Abs(v.X) <= 1000 && math.Abs(v.Y) <= 1000 && math.Abs(v.Z) <= 1000
}
func (s StudioScene) Check(m Mesh) error {
	if e := CheckObjectTransforms18(s); e != nil { return e }
	if e := CheckMaps17(s); e != nil {
		return e
	}
	if e := CheckRegions17(s, m); e != nil {
		return e
	}
	if e := CheckMaterialLayers(s); e != nil {
		return e
	}
	if e := validateAI(m); e != nil {
		return e
	}
	if s.Topology != studioFingerprint(m, false) || len(s.Objects) != len(Shells(m)) {
		return errors.New("Scene topology changed; rebuild scene mapping")
	}
	if s.End < 1 || s.End > 10000 || s.FPS < 1 || s.FPS > 60 || s.Frame < 0 || s.Frame > s.End {
		return errors.New("Invalid timeline")
	}
	l := s.Light
	if (l.Kind != "directional" && l.Kind != "point" && l.Kind != "area") || !validStudioVec(l.Position) || l.Position.dot(l.Position) < .01 || !finite(l.Intensity) || l.Intensity < 0 || l.Intensity > 4 || !finite(l.Ambient) || l.Ambient < 0 || l.Ambient > 1 || !finite(l.Size) || l.Size < 0 || l.Size > 4 {
		return errors.New("Invalid light")
	}
	for _, o := range s.Objects {
		for _, v := range []float64{o.Material.Roughness, o.Material.Metallic, o.Material.Specular} {
			if !finite(v) || v < 0 || v > 1 {
				return errors.New("Invalid material")
			}
		}
	}
	if s.CameraSet {
		c := s.Camera
		if !finite(c.Yaw) || !finite(c.Pitch) || !finite(c.Zoom) || c.Zoom < .1 || c.Zoom > 12 || !finite(c.PanX) || !finite(c.PanY) {
			return errors.New("Invalid render camera")
		}
	}
	return nil
}
func (r StudioRig) Check(m Mesh) error {
	if e := CheckLimits17(r); e != nil {
		return e
	}
	if len(r.Bones) == 0 || len(r.Bones) > 64 || r.Rest != studioFingerprint(m, true) || len(r.Weights) != len(m.V) {
		return errors.New("Bind skeleton to current rest mesh first")
	}
	for i, b := range r.Bones {
		if b.Parent >= i || b.Parent < -1 || !validStudioVec(b.Head) || !validStudioVec(b.Tail) || b.Tail.sub(b.Head).dot(b.Tail.sub(b.Head)) < 1e-10 {
			return errors.New("Invalid bone")
		}
	}
	for _, w := range r.Weights {
		if w.A < 0 || w.A >= len(r.Bones) || w.B < 0 || w.B >= len(r.Bones) || !finite(w.Weight) || w.Weight < 0 || w.Weight > 1 {
			return errors.New("Invalid skin weights")
		}
	}
	if len(r.Keys) > 20000 {
		return errors.New("Too many keyframes")
	}
	for _, k := range r.Keys {
		if k.Bone < 0 || k.Bone >= len(r.Bones) || k.Frame < 0 || k.Frame > 10000 || !validStudioVec(k.Rotation) {
			return errors.New("Invalid keyframe")
		}
	}
	return nil
}
func AutoStudioBones(m Mesh) ([]StudioBone, error) {
	if e := validateAI(m); e != nil {
		return nil, e
	}
	lo, hi := m.V[0], m.V[0]
	for _, v := range m.V {
		lo = vlo(lo, v)
		hi = vhi(hi, v)
	}
	d := hi.Z - lo.Z
	if d < 1e-4 {
		return nil, errors.New("Mesh too flat for vertical rig")
	}
	c := lo.add(hi).mul(.5)
	out := []StudioBone{}
	for i := 0; i < 3; i++ {
		out = append(out, StudioBone{"Bone " + studioNumber(i+1), i - 1, Vec{c.X, c.Y, lo.Z + d*float64(i)/3}, Vec{c.X, c.Y, lo.Z + d*float64(i+1)/3}})
	}
	return out, nil
}
func BindStudioRig(m Mesh, bones []StudioBone) (StudioRig, error) {
	r := StudioRig{}
	if e := validateAI(m); e != nil {
		return r, e
	}
	if len(m.V) > 200000 || len(bones) == 0 || len(bones) > 64 {
		return r, errors.New("Rig supports 1–64 bones and <=200k vertices")
	}
	r = StudioRig{Rest: studioFingerprint(m, true), Bones: append([]StudioBone(nil), bones...), Weights: make([]StudioWeight, len(m.V))}
	for i, b := range bones {
		if b.Parent >= i || b.Parent < -1 || !validStudioVec(b.Head) || !validStudioVec(b.Tail) || dist2(b.Head, b.Tail) < 1e-10 {
			return StudioRig{}, errors.New("Invalid bone")
		}
	}
	for i, v := range m.V {
		a, b := 0, 0
		da, db := math.Inf(1), math.Inf(1)
		for j, k := range bones {
			d := k.Tail.sub(k.Head)
			t := math.Max(0, math.Min(1, v.sub(k.Head).dot(d)/d.dot(d)))
			ds := dist2(v, k.Head.add(d.mul(t)))
			if ds < da {
				b, db = a, da
				a, da = j, ds
			} else if ds < db {
				b, db = j, ds
			}
		}
		w := 1.
		if len(bones) > 1 {
			w = (db + 1e-8) / (da + db + 2e-8)
		}
		r.Weights[i] = StudioWeight{a, b, w}
	}
	return r, r.Check(m)
}
func (r *StudioRig) SetKey(bone, frame int, rotation Vec) error {
	if bone < 0 || bone >= len(r.Bones) || frame < 0 || frame > 10000 || !validStudioVec(rotation) {
		return errors.New("Invalid key")
	}
	for i, k := range r.Keys {
		if k.Bone == bone && k.Frame == frame {
			r.Keys[i].Rotation = rotation
			return nil
		}
	}
	if len(r.Keys) >= 20000 {
		return errors.New("Keyframe limit")
	}
	r.Keys = append(r.Keys, StudioKey{bone, frame, rotation})
	return nil
}
func (r StudioRig) Rotation(bone, frame int) Vec {
	return LimitRotation17(r, bone, r.rawRotation17(bone, frame))
}
func (r StudioRig) rawRotation17(bone, frame int) Vec {
	var a, b *StudioKey
	for i := range r.Keys {
		k := &r.Keys[i]
		if k.Bone != bone {
			continue
		}
		if k.Frame <= frame && (a == nil || k.Frame > a.Frame) {
			a = k
		}
		if k.Frame >= frame && (b == nil || k.Frame < b.Frame) {
			b = k
		}
	}
	if a == nil && b == nil {
		return Vec{}
	}
	if a == nil {
		return b.Rotation
	}
	if b == nil || a.Frame == b.Frame {
		return a.Rotation
	}
	t := float64(frame-a.Frame) / float64(b.Frame-a.Frame)
	return a.Rotation.mul(1 - t).add(b.Rotation.mul(t))
}

type studioAffine struct{ X, Y, Z, T Vec }

func (a studioAffine) dir(v Vec) Vec   { return a.X.mul(v.X).add(a.Y.mul(v.Y)).add(a.Z.mul(v.Z)) }
func (a studioAffine) point(v Vec) Vec { return a.dir(v).add(a.T) }
func studioRotate(v, r Vec) Vec {
	sx, cx := math.Sincos(r.X * math.Pi / 180)
	sy, cy := math.Sincos(r.Y * math.Pi / 180)
	sz, cz := math.Sincos(r.Z * math.Pi / 180)
	v = Vec{v.X, cx*v.Y - sx*v.Z, sx*v.Y + cx*v.Z}
	v = Vec{cy*v.X + sy*v.Z, v.Y, -sy*v.X + cy*v.Z}
	return Vec{cz*v.X - sz*v.Y, sz*v.X + cz*v.Y, v.Z}
}
func studioTransforms(r StudioRig, frame int) []studioAffine {
	out := make([]studioAffine, len(r.Bones))
	for i, b := range r.Bones {
		rot := r.Rotation(i, frame)
		a := studioAffine{studioRotate(Vec{1, 0, 0}, rot), studioRotate(Vec{0, 1, 0}, rot), studioRotate(Vec{0, 0, 1}, rot), Vec{}}
		a.T = b.Head.sub(a.dir(b.Head))
		if b.Parent >= 0 {
			p := out[b.Parent]
			a = studioAffine{p.dir(a.X), p.dir(a.Y), p.dir(a.Z), p.point(a.T)}
		}
		out[i] = a
	}
	return out
}
func PoseStudio(m Mesh, r StudioRig, frame int) (Mesh, error) {
	if e := r.Check(m); e != nil {
		return m, e
	}
	a := studioTransforms(r, frame)
	out := m.Clone()
	for i, v := range m.V {
		w := r.Weights[i]
		out.V[i] = a[w.A].point(v).mul(w.Weight).add(a[w.B].point(v).mul(1 - w.Weight))
		if !validStudioVec(out.V[i]) {
			return m, errors.New("Pose outside allowed bounds")
		}
	}
	return out, nil
}

// A render copy filters hidden shells, retaining the original editable mesh and UVs.
func StudioRenderMesh(m Mesh, s StudioScene) (Mesh, []StudioMaterial, error) {
	if e := s.Check(m); e != nil {
		return m, nil, e
	}
	base, _, e := ComposeLayers(m)
	if e != nil {
		return m, nil, e
	}
	if len(s.Rig.Bones) > 0 && s.Rig.Check(m) == nil {
		posed, e := PoseStudio(m, s.Rig, s.Frame)
		if e != nil {
			return m, nil, e
		}
		base.V = posed.V
	}
	if len(s.ObjectTransforms)>0 {
		base.V,e=TransformSceneVertices18(m,s)
		if e!=nil{return m,nil,e}
	}
	base = ApplyRegions17(base, s.Regions)
	out := base
	out.F = nil
	out.UV = nil
	mat := []StudioMaterial{}
	groups := Shells(m)
	lookup := make([]int, len(m.F))
	for i, g := range groups {
		for _, f := range g {
			lookup[f] = i
		}
	}
	for i, f := range base.F {
		o := s.Objects[lookup[i]]
		if o.Hidden {
			continue
		}
		out.F = append(out.F, f)
		if len(base.UV) > 0 {
			out.UV = append(out.UV, base.UV[i])
		}
		mat = append(mat, LayeredMaterial(s, lookup[i]))
	}
	out.Surface = nil
	out.Layers = nil
	return out, mat, nil
}
func StudioKeyFrames(r StudioRig) []int {
	seen := map[int]bool{}
	for _, k := range r.Keys {
		seen[k.Frame] = true
	}
	v := []int{}
	for k := range seen {
		v = append(v, k)
	}
	sort.Ints(v)
	return v
}
