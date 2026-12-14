package main
import("reflect";"testing")
func TestResizeRegionLocal(t *testing.T){m:=testAIShape();m.V=append(m.V,Vec{.2,0,0});before:=m.Clone();n:=m.ResizeRegion(Vec{},.5,1.2);if n!=1||m.V[4].X<=.2||m.V[1]!=before.V[1]||!reflect.DeepEqual(m.F,before.F){t.Fatal(m.V,n)};x:=m.V[4].X;m.ResizeRegion(Vec{},.5,.8);if m.V[4].X>=x{t.Fatal("shrink failed")}}
