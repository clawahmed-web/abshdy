package main
import("reflect";"testing")
func TestRemoveRegionClosed(t *testing.T){
 m:=testAIShape(); before:=m.Clone(); out,e:=RemoveRegion(m,Vec{1.0/3,1.0/3,0},.15); if e!=nil{t.Fatal(e)}
 if !reflect.DeepEqual(m,before){t.Fatal("input changed")}; if len(out.F)!=6{t.Fatal(len(out.F))}
 counts:=map[[2]int]int{}; for _,f:=range out.F {for _,p:=range [][2]int{{f.A,f.B},{f.B,f.C},{f.C,f.A}}{counts[[2]int{min(p[0],p[1]),max(p[0],p[1])}]++}};for _,n:=range counts{if n!=2{t.Fatal("open cap")}}
}
func TestRemoveRegionRejectsWhole(t *testing.T){m:=testAIShape();out,e:=RemoveRegion(m,Vec{},10);if e==nil||!reflect.DeepEqual(m,out){t.Fatal("unsafe cut")}}
func TestRemoveRegionPreservesUV(t *testing.T){m,_,e:=ProjectColors(testAIShape(),[]Ref{colorRef(angles[0],RGB{12,34,56})});if e!=nil{t.Fatal(e)};out,e:=RemoveRegion(m,Vec{1.0/3,1.0/3,0},.15);if e!=nil{t.Fatal(e)};if !reflect.DeepEqual(out.UV[:3],m.UV[1:])||out.UV[3].Texture!=-1{t.Fatal("UV lost")}}
