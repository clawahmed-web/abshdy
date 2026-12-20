package main

import ("slices"; "testing")

func Test18DefaultPanelDockStateIsComplete(t *testing.T) {
 s:=DefaultPanelDockState18()
 if err:=ValidatePanelDockState18(s);err!=nil{t.Fatal(err)}
 if len(s.Groups)!=1||len(s.Groups[0].Tabs)!=6||s.FocusedGroup!="main"{t.Fatalf("%+v",s)}
}
func Test18SplitAndMovePanelTabsAcrossGroups(t *testing.T) {
 base:=DefaultPanelDockState18(); s,err:=SplitPanelTab18(base,"layers","right");if err!=nil{t.Fatal(err)}
 if len(s.Groups)!=2||s.Groups[1].Tabs[0]!="layers"||s.FocusedGroup!="right"{t.Fatalf("%+v",s)}
 moved,err:=MovePanelTab18(s,"view","right",0);if err!=nil{t.Fatal(err)}
 if len(moved.Groups)!=2||moved.Groups[1].Tabs[0]!="view"||moved.Groups[1].Tabs[1]!="layers"||moved.Groups[1].Active!="view"{t.Fatalf("%+v",moved)}
 if err:=ValidatePanelDockState18(moved);err!=nil{t.Fatal(err)}
 if len(base.Groups[0].Tabs)!=6{t.Fatal("operation mutated input state")}
}
func Test18MoveRemovesEmptySourceGroup(t *testing.T) {
 s,err:=SplitPanelTab18(DefaultPanelDockState18(),"scene","split");if err!=nil{t.Fatal(err)}
 for _,key:=range []string{"generate","edit","layers","model","view"}{s,err=MovePanelTab18(s,key,"split",-1);if err!=nil{t.Fatal(err)}}
 if len(s.Groups)!=1||s.Groups[0].ID!="split"||len(s.Groups[0].Tabs)!=6{t.Fatalf("%+v",s)}
}
func Test18PanelDockRejectsCorruptStatesAndOperations(t *testing.T) {
 s:=DefaultPanelDockState18();bad:=clonePanelDockState18(s);bad.Groups[0].Tabs[1]=bad.Groups[0].Tabs[0]
 if ValidatePanelDockState18(bad)==nil{t.Fatal("duplicate tab accepted")}
 if _,err:=MovePanelTab18(s,"missing","main",0);err==nil{t.Fatal("unknown tab moved")}
 if _,err:=MovePanelTab18(s,"edit","missing",0);err==nil{t.Fatal("unknown target accepted")}
 if _,err:=SplitPanelTab18(s,"generate","main");err==nil{t.Fatal("duplicate group ID accepted")}
 solo,err:=SplitPanelTab18(s,"scene","solo");if err!=nil{t.Fatal(err)}
 if _,err:=SplitPanelTab18(solo,"scene","new");err==nil{t.Fatal("single-tab source split")}
}
func Test18PanelDockActivationTracksFocusedGroup(t *testing.T) {
 s,err:=SplitPanelTab18(DefaultPanelDockState18(),"model","right");if err!=nil{t.Fatal(err)}
 s,err=ActivatePanelTabInGroup18(s,"main","scene");if err!=nil{t.Fatal(err)}
 if s.Groups[0].Active!="scene"||s.FocusedGroup!="main"{t.Fatalf("%+v",s)}
 if _,err:=ActivatePanelTabInGroup18(s,"main","model");err==nil{t.Fatal("tab activated in wrong group")}
}

func Test18MovePanelTabSameGroupBeforeAndAfter(t *testing.T) {
	original := DefaultPanelDockState18()
	after, err := MovePanelTab18(original, "edit", "main", 2)
	if err != nil { t.Fatal(err) }
	wantAfter := []string{"generate", "layers", "edit", "model", "view", "scene"}
	if !slices.Equal(after.Groups[0].Tabs, wantAfter) {
		t.Fatalf("move after target: got %v want %v", after.Groups[0].Tabs, wantAfter)
	}
	before, err := MovePanelTab18(after, "edit", "main", 1)
	if err != nil { t.Fatal(err) }
	if !slices.Equal(before.Groups[0].Tabs, original.Groups[0].Tabs) {
		t.Fatalf("move before target did not restore order: got %v want %v", before.Groups[0].Tabs, original.Groups[0].Tabs)
	}
	if !slices.Equal(original.Groups[0].Tabs, []string{"generate", "edit", "layers", "model", "view", "scene"}) {
		t.Fatalf("input state mutated: %v", original.Groups[0].Tabs)
	}
}

func Test18DockGroupKeyboardFocusWraps(t *testing.T) {
	s := DefaultPanelDockState18()
	s,err:=SplitPanelTab18(s,"scene","second")
	if err!=nil { t.Fatal(err) }
	s,err=SplitPanelTab18(s,"view","third")
	if err!=nil { t.Fatal(err) }
	if got:=PanelDockGroupStep18(s,"main",1);got!="second"{t.Fatalf("next group=%q",got)}
	if got:=PanelDockGroupStep18(s,"second",1);got!="third"{t.Fatalf("third group=%q",got)}
	if got:=PanelDockGroupStep18(s,"third",1);got!="main"{t.Fatalf("forward wrap=%q",got)}
	if got:=PanelDockGroupStep18(s,"main",-1);got!="third"{t.Fatalf("backward wrap=%q",got)}
	if got:=PanelDockGroupStep18(s,"missing",1);got!=""{t.Fatalf("invalid focus=%q",got)}
}

func Test18DetachAndRedockPanelGroup(t *testing.T) {
	base:=DefaultPanelDockState18()
	detached,err:=DetachPanelTab18(base,"scene","floating-scene")
	if err!=nil{t.Fatal(err)}
	if detached.FocusedGroup!="main"||len(detached.Groups)!=2||!detached.Groups[1].Detached{t.Fatalf("detached state: %+v",detached)}
	if err:=ValidatePanelDockState18(detached);err!=nil{t.Fatal(err)}
	visible:=VisiblePanelDockGroups18(detached,2)
	if len(visible)!=1||visible[0].ID!="main"{t.Fatalf("floating group leaked into dock columns: %+v",visible)}
	if got:=PanelDockGroupStep18(detached,"main",1);got!="main"{t.Fatalf("group navigation entered floating group: %q",got)}
	activated,err:=ActivatePanelTabInDetachedGroup18(detached,"floating-scene","scene")
	if err!=nil{t.Fatal(err)}
	if activated.FocusedGroup!="main"||activated.Groups[1].Active!="scene"{t.Fatalf("floating activation stole dock focus: %+v",activated)}
	redocked,err:=DockPanelGroup18(activated,"floating-scene")
	if err!=nil{t.Fatal(err)}
	if redocked.FocusedGroup!="floating-scene"||redocked.Groups[1].Detached{t.Fatalf("redocked state: %+v",redocked)}
	if got:=VisiblePanelDockGroups18(redocked,2);len(got)!=2||got[1].ID!="floating-scene"{t.Fatalf("redocked group not visible: %+v",got)}
	if err:=ValidatePanelDockState18(redocked);err!=nil{t.Fatal(err)}
}

func Test18DockRequiresOneDockedGroupAndSupportsMultipleFloats(t *testing.T) {
	s:=DefaultPanelDockState18()
	s.Groups[0].Detached=true
	if ValidatePanelDockState18(s)==nil{t.Fatal("state with no docked group accepted")}
	first,err:=DetachPanelTab18(DefaultPanelDockState18(),"generate","floating-generate")
	if err!=nil{t.Fatal(err)}
	second,err:=DetachPanelTab18(first,"edit","floating-edit")
	if err!=nil{t.Fatal(err)}
	if DetachedPanelGroupCount18(second)!=2||DockedPanelGroupCount18(second)!=1{t.Fatalf("multiple detached groups not retained: %+v",second)}
	if err:=ValidatePanelDockState18(second);err!=nil{t.Fatal(err)}
	if got:=PanelDockGroupStep18(second,"main",1);got!="main"{t.Fatalf("dock focus entered floating group: %q",got)}
	if got:=VisiblePanelDockGroups18(second,2);len(got)!=1||got[0].ID!="main"{t.Fatalf("floating groups appeared in dock columns: %+v",got)}
}

func Test18DockGroupWidthValidation(t *testing.T) {
	s := DefaultPanelDockState18()
	s.Groups[0].Width = 239
	if ValidatePanelDockState18(s) == nil { t.Fatal("dock width below minimum accepted") }
	s = DefaultPanelDockState18()
	s.Groups[0].Width = 401
	if ValidatePanelDockState18(s) == nil { t.Fatal("dock width above maximum accepted") }
	s = DefaultPanelDockState18()
	s.Groups[0].Width = 0
	if ValidatePanelDockState18(s) != nil { t.Fatal("legacy missing width should remain readable") }
	if got:=NormalizePanelDockWidths18(s).Groups[0].Width; got != 250 { t.Fatalf("legacy width default=%d",got) }
}

func Test18VisibleDockGroupsAlwaysIncludeFocus(t *testing.T) {
	s := DefaultPanelDockState18()
	for _, key := range []string{"scene", "view", "model", "layers"} {
		var err error
		s, err = SplitPanelTab18(s, key, "group-"+key)
		if err != nil { t.Fatal(err) }
	}
	for _, tc := range []struct{ focus string; want []string }{
		{"main", []string{"main", "group-scene"}},
		{"group-view", []string{"group-scene", "group-view"}},
		{"group-layers", []string{"group-model", "group-layers"}},
	} {
		focused, err := ActivatePanelTabInGroup18(s, tc.focus, s.Groups[panelGroupIndex18(s,tc.focus)].Active)
		if err != nil { t.Fatal(err) }
		got := VisiblePanelDockGroups18(focused, 2)
		ids := make([]string,len(got))
		for i := range got { ids[i] = got[i].ID }
		if !slices.Equal(ids,tc.want) { t.Fatalf("focus %s: got %v want %v",tc.focus,ids,tc.want) }
		if len(got)>0 { got[0].Tabs[0] = "corrupted" }
		if ValidatePanelDockState18(focused)!=nil { t.Fatal("visible group mutation corrupted source state") }
	}
	if got:=VisiblePanelDockGroups18(s,0);len(got)!=0 { t.Fatalf("zero visible limit returned %d groups",len(got)) }
}

func Test18MoveWithinSingleTabGroupIsSafe(t *testing.T) {
	s, err := SplitPanelTab18(DefaultPanelDockState18(), "scene", "solo")
	if err != nil { t.Fatal(err) }
	got, err := MovePanelTab18(s, "scene", "solo", 0)
	if err != nil { t.Fatal(err) }
	if len(got.Groups) != 2 || got.Groups[1].ID != "solo" || len(got.Groups[1].Tabs) != 1 || got.Groups[1].Tabs[0] != "scene" {
		t.Fatalf("single-tab same-group move corrupted layout: %+v", got)
	}
}

 
func Test18DockKeyboardTraversalStaysInsideFocusedGroup(t *testing.T) {
	s, err := SplitPanelTab18(DefaultPanelDockState18(), "scene", "secondary")
	if err != nil { t.Fatal(err) }
	if got := PanelDockTabStep18(s, "scene", 1); got != "scene" { t.Fatalf("single tab group moved to %q", got) }
	if got := PanelDockTabStep18(s, "generate", 1); got != "generate" { t.Fatalf("ignored invalid current tab: %q", got) }
	s, err = MovePanelTab18(s, "view", "secondary", 0)
	if err != nil { t.Fatal(err) }
	if got := PanelDockTabStep18(s, "view", 1); got != "scene" { t.Fatalf("next focused-group tab = %q", got) }
	if got := PanelDockTabStep18(s, "scene", -1); got != "view" { t.Fatalf("previous focused-group tab = %q", got) }
}

 
func Test18MoveFocusedPanelToAdjacentGroupBothDirections(t *testing.T) {
	s, err := SplitPanelTab18(DefaultPanelDockState18(), "scene", "secondary")
	if err != nil { t.Fatal(err) }
	s, err = ActivatePanelTabInGroup18(s, "main", "edit")
	if err != nil { t.Fatal(err) }
	moved, key, err := MoveFocusedPanelToAdjacentGroup18(s, 1)
	if err != nil { t.Fatal(err) }
	if key != "edit" || moved.FocusedGroup != "secondary" || panelGroupContains18(moved.Groups[1], "edit") < 0 {
		t.Fatalf("forward adjacent move: key=%q state=%+v", key, moved)
	}
	back, key, err := MoveFocusedPanelToAdjacentGroup18(moved, -1)
	if err != nil { t.Fatal(err) }
	if key != "edit" || back.FocusedGroup != "main" || panelGroupContains18(back.Groups[0], "edit") < 0 {
		t.Fatalf("backward adjacent move: key=%q state=%+v", key, back)
	}
	if _, _, err := MoveFocusedPanelToAdjacentGroup18(back, -1); err == nil { t.Fatal("moving left from first group should be rejected") }
	if _, _, err := MoveFocusedPanelToAdjacentGroup18(back, 0); err == nil { t.Fatal("zero direction should be rejected") }
}
