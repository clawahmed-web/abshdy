package main

// Workspace18 routes a tab to existing tools without replacing the project.
type Workspace18 struct {
	Name, Panel, Tool                 string
	ModelPage, PreciseTab, StudioPage int
}

var workspaces18 = []Workspace18{
	{"Generate", "generate", "object", 0, 0, 0},
	{"Layout", "edit", "object", 0, 0, 0},
	{"Model", "model", "object", 0, 0, 0},
	{"Sculpt", "edit", "sculpt", 0, 0, 0},
	{"Paint", "edit", "paint", 0, 0, 0},
	{"UV", "model", "object", 5, 3, 0},
	{"Animate", "studio15", "object", 0, 0, 1},
	{"Shade", "material", "object", 0, 0, 0},
}

func ActiveWorkspace18(panel, tool string, model, precise int) int {
	switch panel {
	case "generate":
		return 0
	case "model":
		if model == 2 || (model == 5 && precise == 3) {
			return 5
		}
		return 2
	case "edit":
		if tool == "sculpt" {
			return 3
		}
		if tool == "paint" {
			return 4
		}
		return 1
	case "studio15":
		return 6
	case "material", "layers":
		return 7
	case "view":
		return 1
	}
	return -1
}

// Slot18 distributes the available pixels without overlap or cumulative rounding.
func Slot18(width, count, index int) (int, int) {
	if count <= 0 || index < 0 || index >= count || width < count*4 {
		return 0, 0
	}
	a, b := index*width/count, (index+1)*width/count
	return a, b - a - 3
}
