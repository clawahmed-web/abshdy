package main

import (
	"errors"
	"math"
	"sort"
)

// Rest inspection is a temporary view. Keep visibility and materials,
// but suppress both object transforms and skeletal pose in the view copy.
func SceneView18(s StudioScene, rest bool) StudioScene {
	if rest {
		s.ObjectTransforms = nil
		s.Rig = StudioRig{}
	}
	return s
}

// scenePickMesh18 uses the same geometry and visible-face order as StudioRenderMesh.
func scenePickMesh18(m Mesh, view StudioScene) (Mesh, []int, []int, error) {
	if e := view.Check(m); e != nil { return Mesh{}, nil, nil, e }
	verts, e := TransformSceneVertices18(m, view)
	if e != nil { return Mesh{}, nil, nil, e }
	if len(view.Rig.Bones) > 0 && view.Rig.Check(m) == nil {
		p, e := PoseStudio(m, view.Rig, view.Frame)
		if e != nil { return Mesh{}, nil, nil, e }
		verts = p.V
	}
	owners := make([]int, len(m.F))
	for id, group := range Shells(m) {
		for _, fi := range group { owners[fi] = id }
	}
	shown := Mesh{V: verts}
	var original []int
	for fi, f := range m.F {
		if !view.Objects[owners[fi]].Hidden {
			shown.F = append(shown.F, f)
			original = append(original, fi)
		}
	}
	return shown, original, owners, nil
}

func validScenePixel18(w, h int, x, y float64) bool {
	return w > 0 && h > 0 && finite(x) && finite(y) && x >= 0 && y >= 0 && x < float64(w) && y < float64(h)
}

// Return original face and object IDs, even when preceding shells are hidden.
func PickSceneObject18(m Mesh, s StudioScene, c Camera, w, h int, x, y float64, rest bool) (int, int, bool, error) {
	if !validScenePixel18(w,h,x,y) { return -1,-1,false,nil }
	if e:=s.Check(m);e!=nil{return -1,-1,false,e}
	shown, original, owners, e := scenePickMesh18(m, SceneView18(s,rest))
	if e != nil { return -1,-1,false,e }
	fi, _, hit := PickFace(shown,c,w,h,x,y)
	if !hit { return -1,-1,false,nil }
	face := original[fi]
	return owners[face],face,true,nil
}

// Region editing displays the rest skeleton (no pose) but retains object transforms
// and visibility, so picking and world-space brush radius agree with the viewport.
// Restrict changes to the hit shell and store the original topology's mask indices.
func RegionView18(s StudioScene) StudioScene {
	s.Rig = StudioRig{}
	return s
}

func SceneRegionBrush18(m Mesh, s StudioScene, r Region17, c Camera, w,h int, x,y,radius float64, add bool) (Region17, bool, error) {
	if len(r.Mask) != len(m.F) || !finite(radius) || radius <= 0 {
		return r,false,errors.New("Invalid scene region brush")
	}
	if !validScenePixel18(w,h,x,y) { return r,false,nil }
	if e:=s.Check(m);e!=nil{return r,false,e}
	shown, original, owners, e := scenePickMesh18(m,RegionView18(s))
	if e != nil { return r,false,e }
	id, at, hit := PickFace(shown,c,w,h,x,y)
	if !hit { return r,false,nil }
	face := original[id]
	normal := faceNormal(shown,shown.F[id])
	out := r
	out.Mask = append([]bool(nil),r.Mask...)
	for i, f := range shown.F {
		fi := original[i]
		if owners[fi] != owners[face] { continue }
		center := shown.V[f.A].add(shown.V[f.B]).add(shown.V[f.C]).mul(1./3)
		if fi == face || (dist2(at,center) <= radius*radius && faceNormal(shown,f).dot(normal) > .2) {
			out.Mask[fi] = add
		}
	}
	return out,true,nil
}

type transformChange18 struct {
	Before,After ObjectTransform18
}
type TransformHistory18 struct {
	fingerprint uint64
	undo,redo []transformChange18
}
const transformHistoryLimit18=32
func (h *TransformHistory18) Clear(){*h=TransformHistory18{}}
func (h *TransformHistory18) Counts()(int,int){return len(h.undo),len(h.redo)}
func (h *TransformHistory18) Apply(m Mesh,s StudioScene,t ObjectTransform18)(StudioScene,error){
	out,e:=SetObjectTransform18(m,s,t)
	if e!=nil{return s,e}
	fp:=studioFingerprint(m,true)
	if h.fingerprint!=fp{h.Clear();h.fingerprint=fp}
	old:=ObjectTransformAt18(s,t.Object)
	if old==t{return s,nil}
	h.undo=append(h.undo,transformChange18{old,t})
	if len(h.undo)>transformHistoryLimit18{h.undo=h.undo[len(h.undo)-transformHistoryLimit18:]}
	h.redo=nil
	return out,nil
}
// Commit a live viewport drag as one undoable operation, not one entry per mouse move.
func (h *TransformHistory18) Commit(m Mesh, s StudioScene, before, after ObjectTransform18) error {
	if before.Object != after.Object || before.Object < 0 || before.Object >= len(s.Objects) {
		return errors.New("Invalid transform transaction")
	}
	if err := s.Check(m); err != nil {
		return err
	}
	if ObjectTransformAt18(s, after.Object) != after {
		return errors.New("Scene transform changed before transaction commit")
	}
	if _, err := SetObjectTransform18(m, s, before); err != nil {
		return err
	}
	fp := studioFingerprint(m, true)
	if h.fingerprint != fp {
		h.Clear()
		h.fingerprint = fp
	}
	if before == after {
		return nil
	}
	h.undo = append(h.undo, transformChange18{before, after})
	if len(h.undo) > transformHistoryLimit18 {
		h.undo = h.undo[len(h.undo)-transformHistoryLimit18:]
	}
	h.redo = nil
	return nil
}

// Reject stale history before changing either the scene or the stack.
func(h *TransformHistory18) Step(m Mesh,s StudioScene,redo bool)(StudioScene,error){
	if h.fingerprint!=studioFingerprint(m,true){return s,errors.New("Transform history belongs to a different rest mesh")}
	src,dst:=&h.undo,&h.redo
	if redo{src,dst=dst,src}
	if len(*src)==0{return s,errors.New("No transform history in this direction")}
	item:=(*src)[len(*src)-1]
	expect,want:=item.After,item.Before
	if redo{expect,want=want,expect}
	if ObjectTransformAt18(s,expect.Object)!=expect{return s,errors.New("Transform history no longer matches the scene")}
	out,e:=SetObjectTransform18(m,s,want)
	if e!=nil{return s,e}
	*src=(*src)[:len(*src)-1]
	*dst=append(*dst,item)
	return out,nil
}

// Sorting by object ID makes save/undo/redo canonical regardless of edit order.
func CanonicalTransforms18(s *StudioScene){
	sort.Slice(s.ObjectTransforms,func(i,j int)bool{return s.ObjectTransforms[i].Object<s.ObjectTransforms[j].Object})
}

// Map a mouse coordinate to the exact capped software-render resolution.
func ScenePickCoordinates18(c Camera,w,h int,x,y float64)(Camera,int,int,float64,float64){
	if w<=0||h<=0{return c,0,0,0,0}
	scale:=math.Min(1,math.Min(960./float64(w),720./float64(h)))
	rw,rh:=max(1,int(float64(w)*scale)),max(1,int(float64(h)*scale))
	c.PanX*=scale
	c.PanY*=scale
	return c,rw,rh,x*float64(rw)/float64(w),y*float64(rh)/float64(h)
}
