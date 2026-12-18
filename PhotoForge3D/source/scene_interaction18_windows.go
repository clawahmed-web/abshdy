//go:build windows

package main

var sceneRest18 bool
var transformHistory18 TransformHistory18

func sceneRestActive18() bool {return outlinerActive18() && sceneRest18}
func toggleSceneRest18(){
	if busy || !studioReady(){return}
	stopStudio()
	sceneRest18=!sceneRest18
	if sceneRest18{setStatus("Rest inspection only; export still uses the scene")}else{setStatus("Transformed scene view")}
}
func sceneHistoryStep18(redo bool){
	if busy || !studioReady(){return}
	if sceneRestActive18(){setStatus("Switch to Scene view to change transforms");return}
	stopStudio()
	out,e:=transformHistory18.Step(mesh,studio,redo)
	if e!=nil{setStatus(e.Error());return}
	studio=out
	setStatus(map[bool]string{true:"Object transform redone",false:"Object transform undone"}[redo])
}
func sceneSelectClick18(x,y int) bool{
	if !outlinerActive18() || busy || !studioReady(){return false}
	c,w,h,px,py:=ScenePickCoordinates18(camera,int(viewport.R-viewport.L),int(viewport.B-viewport.T),float64(x-int(viewport.L)),float64(y-int(viewport.T)))
	id,_,hit,e:=PickSceneObject18(mesh,studio,c,w,h,px,py,sceneRestActive18())
	if e!=nil{setStatus(e.Error());return true}
	if !hit{return false}
	stopStudio()
	studioObject=id
	studioRename,outlinerEditing18=false,false
	// A clicked visible object must not disappear behind a stale search/filter.
	found:=false
	for _,v:=range outlinerMatchesNow18(){if v==id{found=true;break}}
	if !found{outlinerQuery18="";outlinerFilter18=0}
	updateOutliner18()
	setStatus("Selected "+studio.Objects[id].Name)
	return true
}
