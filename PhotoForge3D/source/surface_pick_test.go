package main
import("math";"testing")
func TestPickSurfaceInterior(t *testing.T){
 m:=testAIShape(); c:=Camera{Yaw:0,Pitch:-90,Zoom:1}; p:=project(Vec{.25,.25,0},c,600,600)
 v,ok:=PickSurface(m,c,600,600,p.X,p.Y);if !ok||math.Abs(v.X-.25)>1e-8||math.Abs(v.Y-.25)>1e-8||math.Abs(v.Z)>1e-8{t.Fatal(v,ok)}
 if _,ok:=PickSurface(m,c,600,600,0,0);ok{t.Fatal("hit empty viewport")}
}
