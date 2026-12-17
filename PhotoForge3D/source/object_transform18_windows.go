//go:build windows

package main

import "fmt"

var transformPage18 bool
var transformMode18 int

func changeObjectTransform18(mode,axis int,delta float64) {
	if busy || !studioReady(){return}
	stopStudio()
	t:=ObjectTransformAt18(studio,studioObject)
	if mode<0 {t=ObjectTransform18{Object:studioObject,Scale:1}} else {t=StepObjectTransform18(t,mode,axis,delta)}
	out,e:=SetObjectTransform18(mesh,studio,t)
	if e!=nil{setStatus(e.Error());return}
	studio=out
	setStatus("Object transform updated; rest mesh unchanged")
}

func drawObjectTransform18(dc uintptr,x int){
	t:=ObjectTransformAt18(studio,studioObject)
	if len(studio.Rig.Bones)>0{
		txt(dc,x,531,"Rig bound: transforms locked",0xf2b16b,true)
		return
	}
	for i,name:=range []string{"Move","Rotate","Scale"}{
		i:=i
		button(dc,x+i*80,529,76,24,name,transformMode18==i,func(){transformMode18=i;invalidate()})
	}
	for i,axis:=range []string{"X","Y","Z"}{
		i:=i
		y:=557+i*28
		if transformMode18==2 && i>0{break}
		v:=[]float64{t.Move.X,t.Move.Y,t.Move.Z}[i]
		if transformMode18==1{v=[]float64{t.Rotate.X,t.Rotate.Y,t.Rotate.Z}[i]}
		if transformMode18==2{axis="Uniform";v=t.Scale}
		txt(dc,x,y+4,fmt.Sprintf("%s %.2f",axis,v),0xc5ced9,true)
		button(dc,x+144,y,42,24,"-",false,func(){changeObjectTransform18(transformMode18,i,-1)})
		button(dc,x+190,y,42,24,"+",false,func(){changeObjectTransform18(transformMode18,i,1)})
	}
	button(dc,x,645,236,25,"Reset object transform",false,func(){changeObjectTransform18(-1,0,0)})
}
