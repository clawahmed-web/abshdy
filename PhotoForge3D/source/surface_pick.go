package main

import "math"

// PickSurface returns the nearest front-facing triangle intersection at a
// viewport pixel. Unlike vertex picking, it works in the middle of a face.
func PickSurface(m Mesh,c Camera,w,h int,x,y float64)(Vec,bool){
 p:=make([]Point,len(m.V)); for i,v:=range m.V {p[i]=project(v,c,w,h)}
 _,_,o:=basis(c.Yaw,c.Pitch); best:=math.Inf(-1); var hit Vec; found:=false
 edge:=func(a,b Point,x,y float64)float64{return (x-a.X)*(b.Y-a.Y)-(y-a.Y)*(b.X-a.X)}
 for _,f:=range m.F {
  a,b,d:=p[f.A],p[f.B],p[f.C]; va,vb,vc:=m.V[f.A],m.V[f.B],m.V[f.C]
  if vb.sub(va).cross(vc.sub(va)).dot(o)<=0 {continue}
  area:=edge(a,b,d.X,d.Y); if math.Abs(area)<1e-9 {continue}
  u,v:=edge(b,d,x,y)/area,edge(d,a,x,y)/area; z:=1-u-v
  if u<0||v<0||z<0 {continue}; depth:=u*a.Z+v*b.Z+z*d.Z
  if depth>best {best=depth;hit=va.mul(u).add(vb.mul(v)).add(vc.mul(z));found=true}
 };return hit,found
}
