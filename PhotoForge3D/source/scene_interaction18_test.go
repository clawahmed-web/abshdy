package main

import (
	"reflect"
	"testing"
)

func Test18TransformHistoryRoundtrip(t *testing.T){
	a,b:=cube13(t,Vec{}),cube13(t,Vec{4,0,0})
	m,e:=PasteRegion(a,RegionCopy{V:b.V,F:b.F},Vec{},1,0)
	if e!=nil{t.Fatal(e)}
	m,e=UnwrapTriangleAtlas(m)
	if e!=nil{t.Fatal(e)}
	original:=m.Clone()
	s:=NewStudioScene(m)
	var h TransformHistory18
	base:=s
	s,e=h.Apply(m,s,ObjectTransform18{Object:1,Move:Vec{1,0,0},Scale:1})
	if e!=nil{t.Fatal(e)}
	first:=s
	s,e=h.Apply(m,s,ObjectTransform18{Object:0,Rotate:Vec{0,0,30},Scale:2})
	if e!=nil{t.Fatal(e)}
	second:=s
	s,e=h.Step(m,s,false)
	if e!=nil||!reflect.DeepEqual(s,first){t.Fatal("undo first",e)}
	s,e=h.Step(m,s,false)
	if e!=nil||!reflect.DeepEqual(s,base){t.Fatal("undo base",e)}
	s,e=h.Step(m,s,true)
	if e!=nil||!reflect.DeepEqual(s,first){t.Fatal("redo first",e)}
	s,e=h.Step(m,s,true)
	if e!=nil||!reflect.DeepEqual(s,second){t.Fatal("redo second",e)}
	s,e=h.Step(m,s,false)
	if e!=nil{t.Fatal(e)}
	s,e=h.Apply(m,s,ObjectTransform18{Object:0,Scale:3})
	if e!=nil{t.Fatal(e)}
	if _,r:=h.Counts();r!=0{t.Fatal("redo not cleared")}
	if !reflect.DeepEqual(m,original){t.Fatal("rest mesh changed")}
}

func Test18TransformHistoryGuards(t *testing.T){
	m:=cube13(t,Vec{})
	s:=NewStudioScene(m)
	var h TransformHistory18
	for i:=1;i<=40;i++{
		var e error
		s,e=h.Apply(m,s,ObjectTransform18{Object:0,Move:Vec{float64(i)*.1,0,0},Scale:1})
		if e!=nil{t.Fatal(e)}
	}
	if n,r:=h.Counts();n!=32||r!=0{t.Fatal(n,r)}
	before:=s
	same,e:=h.Apply(m,s,ObjectTransformAt18(s,0))
	if e!=nil||!reflect.DeepEqual(same,before){t.Fatal(e)}
	if n,_:=h.Counts();n!=32{t.Fatal(n)}
	if _,e=h.Apply(m,s,ObjectTransform18{Object:0,Scale:0});e==nil{t.Fatal("invalid edit accepted")}
	stale:=m.Clone()
	stale.V[0].X+=.01
	if _,e=h.Step(stale,s,false);e==nil{t.Fatal("stale history accepted")}
	other,e:=SetObjectTransform18(m,s,ObjectTransform18{Object:0,Scale:2})
	if e!=nil{t.Fatal(e)}
	if _,e=h.Step(m,other,false);e==nil{t.Fatal("divergent history accepted")}
	if n,r:=h.Counts();n!=32||r!=0{t.Fatal("failed step modified history")}
	h.Clear()
	if n,r:=h.Counts();n!=0||r!=0{t.Fatal(n,r)}
}

func Test18SceneRestAndPicking(t *testing.T){
	a,b:=cube13(t,Vec{}),cube13(t,Vec{4,0,0})
	m,e:=PasteRegion(a,RegionCopy{V:b.V,F:b.F},Vec{},1,0)
	if e!=nil{t.Fatal(e)}
	before:=m.Clone()
	s:=NewStudioScene(m)
	s,e=SetObjectTransform18(m,s,ObjectTransform18{Object:1,Move:Vec{0,0,3},Scale:1})
	if e!=nil{t.Fatal(e)}
	// Center the original second shell, then test both locations.
	c:=Camera{Yaw:25,Pitch:18,Zoom:.5}
	p:=project(Vec{4,0,0},c,640,480)
	q:=project(Vec{4,0,3},c,640,480)
	id,fi,hit,e:=PickSceneObject18(m,s,c,640,480,q.X,q.Y,false)
	if e!=nil||!hit||id!=1||fi<12{t.Fatal(id,fi,hit,e)}
	id,_,hit,e=PickSceneObject18(m,s,c,640,480,p.X,p.Y,true)
	if e!=nil||!hit||id!=1{t.Fatal(id,hit,e)}
	s.Objects[0].Hidden=true
	id,fi,hit,e=PickSceneObject18(m,s,c,640,480,q.X,q.Y,false)
	if e!=nil||!hit||id!=1||fi<12{t.Fatal("hidden face index remapped incorrectly",id,fi,hit,e)}
	s.Objects[1].Hidden=true
	_,_,hit,e=PickSceneObject18(m,s,c,640,480,q.X,q.Y,false)
	if e!=nil||hit{t.Fatal("hidden shell picked",e)}
	s.Objects[1].Hidden=false
	rest,_,e:=StudioRenderMesh(m,SceneView18(s,true))
	if e!=nil||!reflect.DeepEqual(rest.V,m.V)||len(rest.F)!=12||len(s.ObjectTransforms)!=1||!reflect.DeepEqual(before,m){t.Fatal("rest view altered project",e)}
}

func Test18ScenePickCoordinates(t *testing.T){
	c,w,h,x,y:=ScenePickCoordinates18(Camera{Zoom:1,PanX:20,PanY:-10},1920,1440,960,720)
	if w!=960||h!=720||x!=480||y!=360||c.PanX!=10||c.PanY!=-5{t.Fatal(c,w,h,x,y)}
}
