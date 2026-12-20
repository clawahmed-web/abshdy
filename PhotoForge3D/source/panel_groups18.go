package main

import "errors"

type PanelGroup18 struct {
	ID string `json:"id"`
	Tabs []string `json:"tabs"`
	Active string `json:"active"`
	Width int `json:"width,omitempty"`
	Detached bool `json:"detached,omitempty"`
}

type PanelDockState18 struct {
	Version int `json:"version"`
	Groups []PanelGroup18 `json:"groups"`
	FocusedGroup string `json:"focused_group"`
}

var panelGroupKeys18 = []string{"generate", "edit", "layers", "model", "view", "scene"}

func DefaultPanelDockState18() PanelDockState18 {
	return PanelDockState18{
		Version: 1,
		Groups: []PanelGroup18{{ID: "main", Tabs: append([]string(nil), panelGroupKeys18...), Active: "generate", Width: 250}},
		FocusedGroup: "main",
	}
}

func clonePanelDockState18(s PanelDockState18) PanelDockState18 {
	out := PanelDockState18{Version: s.Version, FocusedGroup: s.FocusedGroup, Groups: make([]PanelGroup18, len(s.Groups))}
	for i, g := range s.Groups {
		out.Groups[i] = PanelGroup18{ID: g.ID, Active: g.Active, Tabs: append([]string(nil), g.Tabs...), Width: g.Width, Detached: g.Detached}
	}
	return out
}

func panelGroupIndex18(s PanelDockState18, id string) int {
	for i := range s.Groups {
		if s.Groups[i].ID == id { return i }
	}
	return -1
}

func DetachedPanelGroupCount18(state PanelDockState18) int {
	count:=0
	for _,g:=range state.Groups{if g.Detached{count++}}
	return count
}

func DockedPanelGroupCount18(state PanelDockState18) int {
	count:=0
	for _,g:=range state.Groups{if !g.Detached{count++}}
	return count
}

func DockedPanelGroupIndex18(state PanelDockState18,id string) int {
	index:=0
	for _,g:=range state.Groups{
		if g.Detached{continue}
		if g.ID==id{return index}
		index++
	}
	return -1
}

func panelGroupContains18(g PanelGroup18, key string) int {
	for i, tab := range g.Tabs {
		if tab == key { return i }
	}
	return -1
}

func ValidatePanelDockState18(s PanelDockState18) error {
	if s.Version != 1 || len(s.Groups) == 0 || len(s.Groups) > len(panelGroupKeys18) {
		return errors.New("unsupported or empty panel dock state")
	}
	known := make(map[string]bool, len(panelGroupKeys18))
	for _, k := range panelGroupKeys18 { known[k] = true }
	seenTabs := make(map[string]bool, len(panelGroupKeys18))
	seenGroups := make(map[string]bool, len(s.Groups))
	for _, g := range s.Groups {
		if g.ID == "" || seenGroups[g.ID] || len(g.Tabs) == 0 || (g.Width != 0 && (g.Width < 240 || g.Width > 400)) { return errors.New("invalid or empty panel group") }
		seenGroups[g.ID] = true
		if panelGroupContains18(g, g.Active) < 0 { return errors.New("active panel is not in its group") }
		for _, key := range g.Tabs {
			if !known[key] || seenTabs[key] { return errors.New("unknown or duplicate panel tab") }
			seenTabs[key] = true
		}
	}
	if len(seenTabs) != len(panelGroupKeys18) { return errors.New("panel dock state is missing a panel") }
	focused := panelGroupIndex18(s, s.FocusedGroup)
	if focused < 0 || s.Groups[focused].Detached { return errors.New("focused panel group must be docked") }
	docked := 0
	for _, g := range s.Groups { if !g.Detached { docked++ } }
	if docked == 0 { return errors.New("panel dock must retain one docked group") }
	return nil
}

func MovePanelTab18(state PanelDockState18, key, targetID string, position int) (PanelDockState18, error) {
	if err := ValidatePanelDockState18(state); err != nil { return state, err }
	target := panelGroupIndex18(state, targetID)
	if target < 0 { return state, errors.New("target panel group does not exist") }
	source, sourceTab := -1, -1
	for i, g := range state.Groups {
		if at := panelGroupContains18(g, key); at >= 0 { source, sourceTab = i, at; break }
	}
	if source < 0 { return state, errors.New("panel tab does not exist") }

	out := clonePanelDockState18(state)
	tab := out.Groups[source].Tabs[sourceTab]
	out.Groups[source].Tabs = append(out.Groups[source].Tabs[:sourceTab], out.Groups[source].Tabs[sourceTab+1:]...)
	if source == target {
		group := &out.Groups[source]
		if position < 0 { position = 0 }
		if position > len(group.Tabs) { position = len(group.Tabs) }
		group.Tabs = append(group.Tabs, "")
		copy(group.Tabs[position+1:], group.Tabs[position:])
		group.Tabs[position] = tab
		group.Active = key
		out.FocusedGroup = group.ID
		return out, ValidatePanelDockState18(out)
	}
	if out.Groups[source].Active == key && len(out.Groups[source].Tabs) > 0 {
		out.Groups[source].Active = out.Groups[source].Tabs[min(sourceTab, len(out.Groups[source].Tabs)-1)]
	}
	if len(out.Groups[source].Tabs) == 0 {
		out.Groups = append(out.Groups[:source], out.Groups[source+1:]...)
		if source < target { target-- }
	}
	group := &out.Groups[target]
	if position < 0 { position = 0 }
	if position > len(group.Tabs) { position = len(group.Tabs) }
	group.Tabs = append(group.Tabs, "")
	copy(group.Tabs[position+1:], group.Tabs[position:])
	group.Tabs[position] = tab
	group.Active = key
	out.FocusedGroup = group.ID
	return out, ValidatePanelDockState18(out)
}

// DetachPanelTab18 moves one tab into a new floating group while keeping the source docked.
func DetachPanelTab18(state PanelDockState18, key, newGroupID string) (PanelDockState18, error) {
	sourceID:=""
	for _,g:=range state.Groups{if panelGroupContains18(g,key)>=0{sourceID=g.ID;break}}
	if sourceID==""{return state,errors.New("panel tab does not exist")}
	next, err := SplitPanelTab18(state,key,newGroupID)
	if err != nil { return state,err }
	i := panelGroupIndex18(next,newGroupID)
	if i < 0 { return state,errors.New("detached panel group was not created") }
	next.Groups[i].Detached = true
	next.FocusedGroup=sourceID
	if err := ValidatePanelDockState18(next); err != nil { return state,err }
	return next,nil
}

// DockPanelGroup18 reattaches a floating group and focuses it.
func DockPanelGroup18(state PanelDockState18, groupID string) (PanelDockState18,error) {
	if err:=ValidatePanelDockState18(state);err!=nil{return state,err}
	i:=panelGroupIndex18(state,groupID)
	if i<0||!state.Groups[i].Detached{return state,errors.New("floating panel group does not exist")}
	out:=clonePanelDockState18(state)
	out.Groups[i].Detached=false
	out.FocusedGroup=groupID
	return out,ValidatePanelDockState18(out)
}

// ActivatePanelTabInDetachedGroup18 changes a floating group's active tab without stealing dock focus.
func ActivatePanelTabInDetachedGroup18(state PanelDockState18, groupID,key string)(PanelDockState18,error){
	if err:=ValidatePanelDockState18(state);err!=nil{return state,err}
	i:=panelGroupIndex18(state,groupID)
	if i<0||!state.Groups[i].Detached||panelGroupContains18(state.Groups[i],key)<0{return state,errors.New("panel tab does not belong to a floating group")}
	out:=clonePanelDockState18(state)
	out.Groups[i].Active=key
	return out,nil
}

func SplitPanelTab18(state PanelDockState18, key, newGroupID string) (PanelDockState18, error) {
	if err := ValidatePanelDockState18(state); err != nil { return state, err }
	if newGroupID == "" || panelGroupIndex18(state, newGroupID) >= 0 { return state, errors.New("new panel group ID must be unique") }
	if len(state.Groups) >= len(panelGroupKeys18) { return state, errors.New("maximum panel group count reached") }
	source, at := -1, -1
	for i, g := range state.Groups {
		if tabAt := panelGroupContains18(g, key); tabAt >= 0 { source, at = i, tabAt; break }
	}
	if source < 0 { return state, errors.New("panel tab does not exist") }
	if len(state.Groups[source].Tabs) < 2 { return state, errors.New("cannot split the only tab in a group") }
	out := clonePanelDockState18(state)
	out.Groups[source].Tabs = append(out.Groups[source].Tabs[:at], out.Groups[source].Tabs[at+1:]...)
	if out.Groups[source].Active == key { out.Groups[source].Active = out.Groups[source].Tabs[min(at, len(out.Groups[source].Tabs)-1)] }
	out.Groups = append(out.Groups, PanelGroup18{ID: newGroupID, Tabs: []string{key}, Active: key, Width: 250})
	out.FocusedGroup = newGroupID
	return out, ValidatePanelDockState18(out)
}

func ActivatePanelTabInGroup18(state PanelDockState18, groupID, key string) (PanelDockState18, error) {
	if err := ValidatePanelDockState18(state); err != nil { return state, err }
	i := panelGroupIndex18(state, groupID)
	if i < 0 || state.Groups[i].Detached || panelGroupContains18(state.Groups[i], key) < 0 {
		return state, errors.New("panel tab does not belong to the requested group")
	}
	out := clonePanelDockState18(state)
	out.Groups[i].Active = key
	out.FocusedGroup = groupID
	return out, nil
}

 
// PanelDockTabStep18 traverses only the tabs in the currently focused group.
// VisiblePanelDockGroups18 returns a stable window of groups that always includes
// the focused group. Returned groups are cloned so callers cannot mutate state.
// NormalizePanelDockWidths18 migrates older v3 dock preferences that predate
// per-group widths. Zero is the on-disk legacy value; new layouts use 250 px.
func NormalizePanelDockWidths18(state PanelDockState18) PanelDockState18 {
	out := clonePanelDockState18(state)
	for i := range out.Groups {
		if out.Groups[i].Width == 0 { out.Groups[i].Width = 250 }
	}
	return out
}

func VisiblePanelDockGroups18(state PanelDockState18, maxVisible int) []PanelGroup18 {
	if maxVisible <= 0 || ValidatePanelDockState18(state) != nil { return nil }
	docked:=make([]PanelGroup18,0,len(state.Groups))
	for _,g:=range state.Groups{if !g.Detached{docked=append(docked,g)}}
	count := min(maxVisible, len(docked))
	start := 0
	focused := -1
	for i,g:=range docked{if g.ID==state.FocusedGroup{focused=i;break}}
	if focused >= count { start = focused-count+1 }
	out := make([]PanelGroup18, count)
	for i := 0; i < count; i++ {
		g := docked[start+i]
		out[i] = PanelGroup18{ID:g.ID, Tabs:append([]string(nil), g.Tabs...), Active:g.Active, Width:g.Width, Detached:g.Detached}
	}
	return out
}

// PanelDockGroupStep18 cycles focus between dock groups without moving tabs.
func PanelDockGroupStep18(state PanelDockState18, current string, delta int) string {
	if ValidatePanelDockState18(state) != nil || delta==0 { return "" }
	index:=DockedPanelGroupIndex18(state,current)
	count:=DockedPanelGroupCount18(state)
	if index<0||count==0{return ""}
	next := (index+delta)%count
	if next < 0 { next += count }
	for _,g:=range state.Groups{if !g.Detached{if next==0{return g.ID};next--}}
	return ""
}

func PanelDockTabStep18(state PanelDockState18, current string, delta int) string {
	i := panelGroupIndex18(state, state.FocusedGroup)
	if i < 0 || delta == 0 { return current }
	tabs := state.Groups[i].Tabs
	at := panelGroupContains18(state.Groups[i], current)
	if at < 0 || len(tabs) == 0 { return current }
	next := (at + delta%len(tabs)) % len(tabs)
	if next < 0 { next += len(tabs) }
	return tabs[next]
}

 
// MoveFocusedPanelToAdjacentGroup18 moves the active tab to the neighboring group.
func MoveFocusedPanelToAdjacentGroup18(state PanelDockState18, delta int) (PanelDockState18, string, error) {
	if err := ValidatePanelDockState18(state); err != nil { return state, "", err }
	if delta == 0 { return state, "", errors.New("panel group direction must be non-zero") }
	source := panelGroupIndex18(state, state.FocusedGroup)
	if source < 0 { return state, "", errors.New("focused panel group does not exist") }
	docked:=make([]PanelGroup18,0,len(state.Groups))
	for _,g:=range state.Groups{if !g.Detached{docked=append(docked,g)}}
	sourceDocked:=-1
	for i,g:=range docked{if g.ID==state.FocusedGroup{sourceDocked=i;break}}
	target := sourceDocked + delta
	if sourceDocked<0||target < 0 || target >= len(docked) { return state, "", errors.New("no adjacent panel group in that direction") }
	key := state.Groups[source].Active
	next, err := MovePanelTab18(state, key, docked[target].ID, -1)
	if err != nil { return state, "", err }
	return next, key, nil
}
