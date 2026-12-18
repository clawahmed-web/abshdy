package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

// Stable synthetic fixture family v1: two independent textured objects,
// asymmetrical scene transforms, names, materials, region mask and camera.
func sceneFixture18M(t *testing.T, variant int) Project {
	t.Helper()
	a,b:=cube13(t,Vec{}),cube13(t,Vec{4,0,0})
	m,e:=PasteRegion(a,RegionCopy{V:b.V,F:b.F},Vec{},1,0)
	if e!=nil{t.Fatal(e)}
	m,e=UnwrapTriangleAtlas(m)
	if e!=nil{t.Fatal(e)}
	s:=NewStudioScene(m)
	s.Objects[0].Name="First"
	s.Objects[1].Name="Second"
	s.Objects[1].Material=StudioMaterial{.3,.2,.6}
	s.Regions=[]Region17{{"Test mask",RGB{45,90,180},true,make([]bool,len(m.F))}}
	s.Regions[0].Mask[1]=true
	s.MaterialLayers=[]MaterialLayer{{"Finish",1,true,.5,StudioMaterial{.4,.2,.1}}}
	s.Frame=variant
	s,e=SetObjectTransform18(m,s,ObjectTransform18{Object:1,Move:Vec{0,0,1.5},Rotate:Vec{0,15*float64(variant),10},Scale:1+float64(variant)*.1})
	if e!=nil{t.Fatal(e)}
	s.Objects[0].Hidden=variant%2==1
	return Project{Mesh:m,Camera:Camera{Zoom:.4,Yaw:0},Resolution:96,Studio:s}
}

func Test18MProjectPersistence(t *testing.T) {
	for i:=0;i<6;i++{
		t.Run(fmt.Sprintf("fixture-v1-%02d",i),func(t *testing.T){
			p:=sceneFixture18M(t,i)
			path:=filepath.Join(t.TempDir(),"scene.pf3d")
			if e:=SaveProject18(path,p);e!=nil{t.Fatal(e)}
			a,e:=os.ReadFile(path);if e!=nil{t.Fatal(e)}
			q,e:=ReadProject17(path)
			if e!=nil||!reflect.DeepEqual(p,q){t.Fatal("roundtrip mismatch",e)}
			if e=q.Studio.Check(q.Mesh);e!=nil{t.Fatal(e)}
			if e=SaveProject18(path,q);e!=nil{t.Fatal(e)}
			b,e:=os.ReadFile(path);if e!=nil||!bytes.Equal(a,b){t.Fatal("canonical save mismatch",e)}
			p0,_,e:=StudioRenderMesh(p.Mesh,p.Studio);if e!=nil{t.Fatal(e)}
			p1,_,e:=StudioRenderMesh(q.Mesh,q.Studio);if e!=nil||!reflect.DeepEqual(p0,p1){t.Fatal("scene render geometry mismatch",e)}
			// Invalid save cannot overwrite the accepted file.
			q.Camera.Zoom=math.NaN()
			if e=SaveProject18(path,q);e==nil{t.Fatal("accepted invalid save")}
			b,e=os.ReadFile(path);if e!=nil||!bytes.Equal(a,b){t.Fatal("failed save replaced file",e)}
		})
	}
}
func Test18MLegacyAndRecovery(t *testing.T) {
	p:=sceneFixture18M(t,0)
	dir:=t.TempDir()
	h,e:=SaveRecovery17(dir,p,[32]byte{});if e!=nil{t.Fatal(e)}
	q:=sceneFixture18M(t,1)
	if _,e=SaveRecovery17(dir,q,h);e!=nil{t.Fatal(e)}
	got,e:=LoadRecovery17(dir);if e!=nil||!reflect.DeepEqual(got,q){t.Fatal("latest",e)}
	if e=os.WriteFile(filepath.Join(dir,"latest.pf3d"),[]byte("broken"),0600);e!=nil{t.Fatal(e)}
	got,e=LoadRecovery17(dir);if e!=nil||!reflect.DeepEqual(got,p){t.Fatal("previous",e)}
	// A legacy project without the transform field still opens at identity.
	p.Studio.ObjectTransforms=nil
	raw,e:=json.Marshal(p);if e!=nil||bytes.Contains(raw,[]byte("ObjectTransforms")){t.Fatal("legacy transform field",e)}
	path:=filepath.Join(dir,"legacy.pf3d")
	if e=AtomicProject17(path,raw);e!=nil{t.Fatal(e)}
	got,e=ReadProject17(path);if e!=nil||!reflect.DeepEqual(got,p){t.Fatal("legacy load",e)}
}

func Test18MTransformedRegionBrush(t *testing.T){
	p:=sceneFixture18M(t,1)
	m,s:=p.Mesh,p.Studio
	before:=m.Clone()
	c:=Camera{Zoom:.35}
	at:=project(Vec{4,0,1.5},c,800,600)
	r:=Region17{"paint",RGB{5,20,150},true,make([]bool,len(m.F))}
	paint,hit,e:=SceneRegionBrush18(m,s,r,c,800,600,at.X,at.Y,10,true)
	if e!=nil||!hit{t.Fatal("transformed hit",e)}
	found:=false
	for i,on:=range paint.Mask{
		if i<12&&on{t.Fatal("brush leaked onto first shell")}
		if i>=12&&on{found=true}
		if r.Mask[i]{t.Fatal("input mutated")}
	}
	if !found{t.Fatal("no transformed face painted")}
	erased,hit,e:=SceneRegionBrush18(m,s,paint,c,800,600,at.X,at.Y,10,false)
	if e!=nil||!hit||!reflect.DeepEqual(erased.Mask,r.Mask){t.Fatal("erase",e)}
	s.Objects[1].Hidden=true
	miss,hit,e:=SceneRegionBrush18(m,s,r,c,800,600,at.X,at.Y,10,true)
	if e!=nil||hit||!reflect.DeepEqual(miss,r){t.Fatal("hidden surface picked",e)}
	if !reflect.DeepEqual(m,before){t.Fatal("rest geometry/UV mutated")}
	s.Objects[0].Hidden=false
	s.Objects[1].Hidden=false
	// Even a visible independent shell inside a wide radius remains untouched.
	paint,hit,e=SceneRegionBrush18(m,s,r,c,800,600,at.X,at.Y,10,true)
	if e!=nil||!hit{t.Fatal(e)}
	for i:=0;i<12;i++{if paint.Mask[i]{t.Fatal("visible adjacent shell modified")}}
}
