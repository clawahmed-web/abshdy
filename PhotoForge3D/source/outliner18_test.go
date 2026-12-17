package main

import (
	"encoding/json"
	"math"
	"reflect"
	"testing"
)

func Test18OutlinerFilterStableIDs(t *testing.T) {
	o := []StudioObject{{Name:"Body"}, {Name:"Hair", Hidden:true}, {Name:"SHOES"}, {Name:"Hair clip"}}
	for _, tc := range []struct { q string; f int; want []int }{
		{" hair ",0,[]int{1,3}}, {"HAIR",1,[]int{3}}, {"hair",2,[]int{1}}, {"",1,[]int{0,2,3}}, {"missing",0,nil},
	} {
		if got:=OutlinerMatches18(o,tc.q,tc.f); !reflect.DeepEqual(got,tc.want) {t.Fatal(tc,got)}
	}
	ids:=[]int{1,3,5,7,9}
	if id, off:=OutlinerStep18(ids,3,3,3); id!=9 || off!=3 {t.Fatal(id,off)}
	if id, off:=OutlinerStep18(ids,9,-20,3); id!=1 || off!=0 {t.Fatal(id,off)}
	if id, off:=OutlinerSelection18(ids,9,3); id!=9 || off!=3 {t.Fatal(id,off)}
	if id, off:=OutlinerSelection18(nil,1,3); id!=-1 || off!=0 {t.Fatal(id,off)}
}

func Test18OutlinerVisibilityPersistence(t *testing.T) {
	a,b:=cube13(t,Vec{}),cube13(t,Vec{4,0,0})
	m,e:=PasteRegion(a,RegionCopy{V:b.V,F:b.F},Vec{},1,0)
	if e!=nil { t.Fatal(e) }
	m,e=UnwrapTriangleAtlas(m)
	if e!=nil { t.Fatal(e) }
	original:=m.Clone()
	s:=NewStudioScene(m)
	s.Objects[0].Name="Body"
	s.Objects[1].Name="Accessory"
	s.Objects[1].Material.Metallic=.8
	before:=append([]StudioObject(nil),s.Objects...)
	out,e:=OutlinerVisibility18(s.Objects,1,"isolate")
	if e!=nil || !out[0].Hidden || out[1].Hidden || !reflect.DeepEqual(s.Objects,before) {t.Fatal(out,e)}
	s.Objects=out
	visible,mat,e:=StudioRenderMesh(m,s)
	if e!=nil || len(visible.F)!=12 || len(visible.UV)!=12 || mat[0].Metallic!=.8 {t.Fatal(e)}
	data,e:=json.Marshal(s)
	if e!=nil {t.Fatal(e)}
	var loaded StudioScene
	if e=json.Unmarshal(data,&loaded); e!=nil || !reflect.DeepEqual(loaded,s) {t.Fatal(e)}
	s.Objects,e=OutlinerVisibility18(s.Objects,1,"toggle")
	if e!=nil {t.Fatal(e)}
	visible,_,e=StudioRenderMesh(m,s)
	if e!=nil || len(visible.F)!=0 {t.Fatal("all hidden",e)}
	s.Objects,e=OutlinerVisibility18(s.Objects,-1,"show-all")
	if e!=nil || !reflect.DeepEqual(s.Objects,before) || !reflect.DeepEqual(m,original) {t.Fatal("restore changed scene/mesh",e)}
	if _,e=OutlinerVisibility18(s.Objects,99,"toggle");e==nil {t.Fatal("invalid selection")}
	if _,e=OutlinerVisibility18(s.Objects,0,"invalid");e==nil {t.Fatal("invalid action")}
}

func Test18OutlinerFrame(t *testing.T) {
	a,b:=cube13(t,Vec{}),cube13(t,Vec{4,0,0})
	m,e:=PasteRegion(a,RegionCopy{V:b.V,F:b.F},Vec{},1,0)
	if e!=nil {t.Fatal(e)}
	s:=NewStudioScene(m)
	for _, c:=range []Camera{{Yaw:0,Zoom:1},{Yaw:25,Pitch:35,Zoom:2,PanX:75}} {
		got,e:=FrameObject18(m,s,1,c,640,480)
		if e!=nil {t.Fatal(e)}
		minX,maxX,minY,maxY:=math.Inf(1),math.Inf(-1),math.Inf(1),math.Inf(-1)
		for _,i:=range Shells(m)[1] {
			f:=m.F[i]
			for _,j:=range []int{f.A,f.B,f.C} {
				p:=project(m.V[j],got,640,480)
				minX,maxX=math.Min(minX,p.X),math.Max(maxX,p.X)
				minY,maxY=math.Min(minY,p.Y),math.Max(maxY,p.Y)
			}
		}
		if math.Abs((minX+maxX)/2-320)>1e-6 || math.Abs((minY+maxY)/2-240)>1e-6 || minX<0 || maxX>640 || minY<0 || maxY>480 {t.Fatal(got,minX,maxX,minY,maxY)}
	}
	s.Objects[1].Hidden=true
	if _,e=FrameObject18(m,s,1,Camera{Zoom:1},640,480);e==nil {t.Fatal("hidden object framed")}
	if _,e=FrameObject18(m,s,0,Camera{Zoom:1},0,480);e==nil {t.Fatal("zero viewport accepted")}
}
func Test18OutlinerName(t *testing.T) {
	if name,e:=OutlinerName18("  Hair clip  ");e!=nil || name!="Hair clip" {t.Fatal(name,e)}
	for _,name:=range []string{"","  ","bad\x00name","12345678901234567890123456789"} {
		if _,e:=OutlinerName18(name);e==nil {t.Fatal("invalid name accepted",name)}
	}
}
