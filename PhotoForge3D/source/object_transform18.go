package main

import (
	"errors"
	"math"
)

// Object transforms are scene-only, applied about the rest shell centroid.
// Scale is uniform and positive; zero-value scenes have no transform entries.
type ObjectTransform18 struct {
	Object int
	Move, Rotate Vec
	Scale float64
}

func ObjectTransformAt18(s StudioScene, id int) ObjectTransform18 {
	for _, t := range s.ObjectTransforms {
		if t.Object == id { return t }
	}
	return ObjectTransform18{Object:id, Scale:1}
}
func identityTransform18(t ObjectTransform18) bool {
	return t.Move == (Vec{}) && t.Rotate == (Vec{}) && t.Scale == 1
}
func CheckObjectTransforms18(s StudioScene) error {
	if len(s.ObjectTransforms) > len(s.Objects) { return errors.New("Too many object transforms") }
	seen := map[int]bool{}
	for _, t := range s.ObjectTransforms {
		if t.Object < 0 || t.Object >= len(s.Objects) || seen[t.Object] || !validStudioVec(t.Move) || !validStudioVec(t.Rotate) || !finite(t.Scale) || t.Scale < .01 || t.Scale > 20 {
			return errors.New("Invalid object transform")
		}
		seen[t.Object] = true
		if !identityTransform18(t) && len(s.Rig.Bones)>0 { return errors.New("Reset object transforms before binding a rig") }
	}
	return nil
}
func SetObjectTransform18(m Mesh, s StudioScene, t ObjectTransform18) (StudioScene,error) {
	if err:=s.Check(m); err!=nil { return s,err }
	if t.Object<0 || t.Object>=len(s.Objects) { return s,errors.New("Select an object first") }
	out:=s
	out.ObjectTransforms=nil
	for _, old:=range s.ObjectTransforms {
		if old.Object!=t.Object { out.ObjectTransforms=append(out.ObjectTransforms,old) }
	}
	if !identityTransform18(t) {out.ObjectTransforms=append(out.ObjectTransforms,t)}
	CanonicalTransforms18(&out)
	if err:=CheckObjectTransforms18(out);err!=nil{return s,err}
	if _,err:=TransformSceneVertices18(m,out);err!=nil{return s,err}
	return out,nil
}
func TransformSceneVertices18(m Mesh,s StudioScene) ([]Vec,error) {
	if err:=CheckObjectTransforms18(s);err!=nil{return nil,err}
	if len(s.ObjectTransforms)==0{return m.V,nil}
	groups:=Shells(m)
	if len(groups)!=len(s.Objects){return nil,errors.New("Stale object mapping")}
	owners:=make([]int,len(m.V))
	for i:=range owners{owners[i]=-1}
	for id,g:=range groups{
		for _,fi:=range g{
			f:=m.F[fi]
			for _,vi:=range []int{f.A,f.B,f.C}{
				if owners[vi]>=0 && owners[vi]!=id{return nil,errors.New("Objects share vertices; separate topology first")}
				owners[vi]=id
			}
		}
	}
	out:=append([]Vec(nil),m.V...)
	for _,t:=range s.ObjectTransforms{
		if identityTransform18(t){continue}
		pivot:=Vec{}
		n:=0
		for i,id:=range owners{if id==t.Object{pivot=pivot.add(m.V[i]);n++}}
		if n==0{return nil,errors.New("Empty object")}
		pivot=pivot.mul(1/float64(n))
		for i,id:=range owners{
			if id!=t.Object{continue}
			v:=studioRotate(m.V[i].sub(pivot).mul(t.Scale),t.Rotate).add(pivot).add(t.Move)
			if !validStudioVec(v){return nil,errors.New("Object transform outside supported bounds")}
			out[i]=v
		}
	}
	return out,nil
}

func StepObjectTransform18(t ObjectTransform18, mode, axis int, direction float64) ObjectTransform18 {
	if axis<0 || axis>2 || (direction!=1 && direction != -1){return t}
	switch mode{
	case 0:
		v:=[]*float64{&t.Move.X,&t.Move.Y,&t.Move.Z}[axis]
		*v=math.Max(-1000,math.Min(1000,*v+.1*direction))
	case 1:
		v:=[]*float64{&t.Rotate.X,&t.Rotate.Y,&t.Rotate.Z}[axis]
		*v=math.Mod(*v+15*direction,360)
	case 2:
		t.Scale=math.Max(.01,math.Min(20,t.Scale*math.Pow(1.1,direction)))
	}
	return t
}
