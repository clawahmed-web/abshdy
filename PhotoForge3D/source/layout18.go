package main

import (
	"encoding/json"
	"errors"
	"os"
)

// Layout18 is a user preference, separate from .pf3d project content.
type Layout18 struct {
	Version int
	HideReferences, HideProperties, HideShelf bool
	LeftWidth, RightWidth, TopHeight int
	Dock PanelDockState18 `json:"Dock,omitempty"`
}

func DefaultLayout18() Layout18 {
	return Layout18{Version: 3, LeftWidth: 205, RightWidth: 270, TopHeight: 158, Dock: DefaultPanelDockState18()}
}

func validLayout18(l Layout18) bool {
	return l.Version == 3 && ValidatePanelDockState18(l.Dock) == nil &&
		l.LeftWidth >= 180 && l.LeftWidth <= 360 &&
		l.RightWidth >= 240 && l.RightWidth <= 440 &&
		l.TopHeight >= 158 && l.TopHeight <= 240
}

func (l Layout18) PanelSizes() (int, int, int) {
	d := DefaultLayout18()
	left, right, top := l.LeftWidth, l.RightWidth, l.TopHeight
	if left == 0 { left = d.LeftWidth }
	if right == 0 { right = d.RightWidth }
	if top == 0 { top = d.TopHeight }
	if l.HideReferences { left = 0 }
	if l.HideProperties { right = 0 }
	if l.HideShelf { top = 88 }
	return left, right, top
}

// PanelSizesFor18 keeps a usable viewport when saved panels are widened and
// the user opens the app in a smaller window. Stored preferences are unchanged.
func (l Layout18) PanelSizesFor18(width, height int) (int, int, int) {
	left, right, top := l.PanelSizes()
	if width > 0 {
		available := max(0, width-8-420)
		if left+right > available {
			excess := left + right - available
			leftMin, rightMin := 180, 240
			if l.HideReferences { leftMin = 0 }
			if l.HideProperties { rightMin = 0 }
			reduce := min(excess, max(0, left-leftMin))
			left -= reduce
			excess -= reduce
			if excess > 0 {
				right -= min(excess, max(0, right-rightMin))
			}
		}
	}
	if height > 0 && !l.HideShelf {
		top = min(top, max(158, height-190))
	}
	return left, right, top
}

func ReadLayout18(path string) (Layout18, error) {
	l := DefaultLayout18()
	s, e := os.Stat(path)
	if e != nil { return l, e }
	if s.Size() > 4096 { return l, errors.New("Layout settings too large") }
	b, e := os.ReadFile(path)
	if e != nil { return l, e }
	var out Layout18
	if e = json.Unmarshal(b, &out); e != nil { return l, e }
	if out.Version == 1 {
		// Migrate the original visibility-only layout without losing user choices.
		out.Version = 3
		out.LeftWidth, out.RightWidth, out.TopHeight = 205, 270, 158
		out.Dock = DefaultPanelDockState18()
		return out, nil
	}
	if out.Version == 2 {
		// Version 2 stored splitter sizes but had no panel-group model.
		out.Version = 3
		out.Dock = DefaultPanelDockState18()
		return out, nil
	}
	if out.Version == 3 && out.Dock.Version == 0 {
		// Tolerate a partially written v3 layout by restoring only dock defaults.
		out.Dock = DefaultPanelDockState18()
	}
	if out.Version == 3 {
		// Width was absent from earlier v3 panel-group records.
		out.Dock = NormalizePanelDockWidths18(out.Dock)
	}

	if !validLayout18(out) {
		return l, errors.New("Unsupported or invalid layout settings")
	}
	return out, nil
}

func SaveLayout18(path string, l Layout18) error {
	l.Dock = NormalizePanelDockWidths18(l.Dock)
	if !validLayout18(l) { return errors.New("Invalid layout settings") }
	b, e := json.Marshal(l)
	if e != nil { return e }
	return AtomicProject17(path, b)
}
