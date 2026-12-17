package main

import (
	"errors"
	"path/filepath"
	"strings"
)

// Accept an optional .pf3d document path, including paths from Windows
// Explorer/shortcuts. Never interpret document content as a command.
func StartupPath18(args []string) (string, error) {
	if len(args) == 0 {
		return "", nil
	}
	if len(args) == 2 && args[0] == "--open" {
		args = args[1:]
	}
	if len(args) != 1 || strings.HasPrefix(args[0], "-") || !strings.EqualFold(filepath.Ext(args[0]), ".pf3d") {
		return "", errors.New("Usage: PhotoForge3D.exe [--open] project.pf3d")
	}
	return filepath.Abs(args[0])
}
