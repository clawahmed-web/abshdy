//go:build windows

package main

import "path/filepath"

var layout18 = DefaultLayout18()

func loadLayout18() {
	if root, e := runtimeRoot(); e == nil {
		if l, e := ReadLayout18(filepath.Join(root, "layout18.json")); e == nil {
			layout18 = l
		}
	}
}
func setLayout18(l Layout18) {
	if busy || dragging || studioRename {
		return
	}
	layout18 = l
	root, e := runtimeRoot()
	if e == nil {
		e = SaveLayout18(filepath.Join(root, "layout18.json"), l)
	}
	if e != nil {
		setStatus("Layout changed; preferences not saved: " + e.Error())
	} else {
		setStatus("Layout saved | Ctrl+F1/F2/F3 panels; Ctrl+F4 reset")
	}
}
func toggleLayout18(i int) {
	l := layout18
	switch i {
	case 0:
		l.HideReferences = !l.HideReferences
	case 1:
		l.HideProperties = !l.HideProperties
	case 2:
		l.HideShelf = !l.HideShelf
	case 3:
		l = DefaultLayout18()
	}
	setLayout18(l)
}
func drawLayout18(dc uintptr, x, y, width int) {
	labels := []string{"Refs", "Props", "Shelf", "Reset"}
	active := []bool{!layout18.HideReferences, !layout18.HideProperties, !layout18.HideShelf, false}
	for i, label := range labels {
		i := i
		offset, span := Slot18(width, len(labels), i)
		if span >= 36 {
			button(dc, x+offset, y, span, 26, label, active[i], func() { toggleLayout18(i) })
		}
	}
}
