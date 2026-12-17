package main

import (
	"encoding/json"
	"math"
	"reflect"
	"testing"
)

func Test18ObjectTransformIntegrity(t *testing.T){
	a,b:=cube13(t,Vec{}),cube13(t,Vec{4,0,0})
	m,e:=PasteRegion(a,RegionCopy{V:b.V,F:b.F},Vec{},1,0)
	if e!=nil{t.Fatal(e)}
	m,e=UnwrapTriangleAtlas(m)
	if e!=nil{t.Fatal(e)}
	before:=m.Clone()
	s:=NewStudioScene(m)
	s.Objects[1].Material.Metallic=.7
	x:=ObjectTransform18{Object:1,Move:Vec{1,2,3},Rotate:Vec{0,0,90},Scale:2}
	s2,e:=SetObjectTransform18(m,s,x)
	if e!=nil{t.Fatal(e)}
	if len(s.ObjectTransforms)!=0{t.Fatal("original scene modified")}
	out,mat,e:=StudioRenderMesh(m,s2)
	if e!=nil || !reflect.DeepEqual(out.F,m.F) || !reflect.DeepEqual(out.UV,m.UV) || !reflect.DeepEqual(out.Textures,m.Textures) || mat[12].Metallic!=.7 {t.Fatal("material/topology loss",e)}
	for _,fi:=range Shells(m)[0]{f:=m.F[fi];for _,vi:=range []int{f.A,f.B,f.C}{if out.V[vi]!=m.V[vi]{t.Fatal("untouched object changed")}}}
	ids:=map[int]bool{}
	for _,fi:=range Shells(m)[1]{f:=m.F[fi];for _,vi:=range []int{f.A,f.B,f.C}{ids[vi]=true}}
	c:=Vec{}
	for vi:=range ids{c=c.add(m.V[vi])}
	c=c.mul(1/float64(len(ids)))
	for vi:=range ids{want:=studioRotate(m.V[vi].sub(c).mul(2),x.Rotate).add(c).add(x.Move);if dist2(want,out.V[vi])>1e-18{t.Fatal("wrong transform")}}
	data,e:=json.Marshal(s2)
	if e!=nil{t.Fatal(e)}
	var loaded StudioScene
	if e=json.Unmarshal(data,&loaded);e!=nil || !reflect.DeepEqual(loaded,s2){t.Fatal(e)}
	s3,e:=SetObjectTransform18(m,loaded,ObjectTransform18{Object:1,Scale:1})
	if e!=nil || len(s3.ObjectTransforms)!=0 || !reflect.DeepEqual(before,m){t.Fatal("reset modified rest mesh",e)}
}
func Test18ObjectTransformGuard(t *testing.T){
	m:=cube13(t,Vec{})
	s:=NewStudioScene(m)
	for _,x:=range []ObjectTransform18{{Object:99,Scale:1},{Object:0,Scale:0},{Object:0,Scale:math.NaN()},{Object:0,Scale:1,Move:Vec{1001,0,0}}}{
		if _,e:=SetObjectTransform18(m,s,x);e==nil{t.Fatal("invalid transform accepted",x)}
	}
	b,e:=AutoStudioBones(m)
	if e!=nil{t.Fatal(e)}
	s.Rig,e=BindStudioRig(m,b)
	if e!=nil{t.Fatal(e)}
	before:=s.Rig
	if _,e=SetObjectTransform18(m,s,ObjectTransform18{Object:0,Scale:2});e==nil || !reflect.DeepEqual(s.Rig,before){t.Fatal("rig guard failed",e)}
}
func Test18ObjectTransformFrame(t *testing.T){
	m:=cube13(t,Vec{})
	s:=NewStudioScene(m)
	var e error
	s,e=SetObjectTransform18(m,s,ObjectTransform18{Object:0,Move:Vec{3,0,2},Scale:1})
	if e!=nil{t.Fatal(e)}
	c,e:=FrameObject18(m,s,0,Camera{Zoom:1},640,480)
	if e!=nil{t.Fatal(e)}
	v,e:=TransformSceneVertices18(m,s)
	if e!=nil{t.Fatal(e)}
	loX,hiX,loY,hiY:=math.Inf(1),math.Inf(-1),math.Inf(1),math.Inf(-1)
	for _,p:=range v{q:=project(p,c,640,480);loX,hiX=math.Min(loX,q.X),math.Max(hiX,q.X);loY,hiY=math.Min(loY,q.Y),math.Max(hiY,q.Y)}
	if math.Abs((loX+hiX)/2-320)>1e-6 || math.Abs((loY+hiY)/2-240)>1e-6{t.Fatal("framing ignored transform",c)}
}
