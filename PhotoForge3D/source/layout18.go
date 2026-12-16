package main

import (
	"encoding/json"
	"errors"
	"os"
)

// Layout18 is separate from project files: changing panels never alters mesh data.
type Layout18 struct {
	Version                                   int
	HideReferences, HideProperties, HideShelf bool
}

func DefaultLayout18() Layout18 { return Layout18{Version: 1} }
func (l Layout18) PanelSizes() (int, int, int) {
	left, right, top := 205, 270, 158
	if l.HideReferences {
		left = 0
	}
	if l.HideProperties {
		right = 0
	}
	if l.HideShelf {
		top = 88
	}
	return left, right, top
}
func ReadLayout18(path string) (Layout18, error) {
	l := DefaultLayout18()
	s, e := os.Stat(path)
	if e != nil {
		return l, e
	}
	if s.Size() > 4096 {
		return l, errors.New("Layout settings too large")
	}
	b, e := os.ReadFile(path)
	if e != nil {
		return l, e
	}
	var out Layout18
	if e = json.Unmarshal(b, &out); e != nil {
		return l, e
	}
	if out.Version != 1 {
		return l, errors.New("Unsupported layout settings")
	}
	return out, nil
}
func SaveLayout18(path string, l Layout18) error {
	if l.Version != 1 {
		return errors.New("Invalid layout settings")
	}
	b, e := json.Marshal(l)
	if e != nil {
		return e
	}
	return AtomicProject17(path, b)
}
