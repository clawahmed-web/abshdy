package main
import "math"

// ResizeRegion scales the local surface around a pivot with a smooth falloff.
// The operation is local, keeps topology and UVs, and never affects vertices
// outside the radius. factor > 1 grows, factor < 1 shrinks.
func (m *Mesh) ResizeRegion(center Vec,radius,factor float64)int{
 if radius<=0||math.IsNaN(radius)||math.IsInf(radius,0)||factor<=0||math.IsNaN(factor)||math.IsInf(factor,0){return 0}
 count:=0;for i,v:=range m.V{d:=v.sub(center);q:=d.dot(d)/(radius*radius);if q>=1||q==0{continue};f:=1+(factor-1)*(1-q)*(1-q);m.V[i]=center.add(d.mul(f));count++};return count
}
