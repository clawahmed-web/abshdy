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

// Use the same visible-face order as StudioRenderMesh. The returned face ID
// is in the original mesh, even when preceding shells are hidden.
func PickSceneObject18(m Mesh, s StudioScene, c Camera, w, h int, x, y float64, rest bool) (int, int, bool, error) {
	if w <= 0 || h <= 0 || !finite(x) || !finite(y) || x < 0 || y < 0 || x >= float64(w) || y >= float64(h) {
		return -1,-1,false,nil
	}
	if e := s.Check(m); e != nil { return -1,-1,false,e }
	view := SceneView18(s,rest)
	verts,e := TransformSceneVertices18(m,view)
	if e!=nil {return -1,-1,false,e}
	if len(view.Rig.Bones)>0 && view.Rig.Check(m)==nil {
		p,e:=PoseStudio(m,view.Rig,view.Frame)
		if e!=nil{return -1,-1,false,e}
		verts=p.V
	}
	ids:=make([]int,len(m.F))
	for id,g:=range Shells(m){for _,fi:=range g{ids[fi]=id}}
	shown:=Mesh{V:verts}
	var original []int
	for fi,f:=range m.F {
		if !view.Objects[ids[fi]].Hidden {
			shown.F=append(shown.F,f)
			original=append(original,fi)
		}
	}
	fi,_,hit:=PickFace(shown,c,w,h,x,y)
	if !hit{return -1,-1,false,nil}
	face:=original[fi]
	return ids[face],face,true,nil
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
