//go:build windows

package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

func startExistingPaint16() {
	if busy || len(mesh.F) == 0 || len(refs) == 0 {
		setStatus("Open a mesh and add a reference first")
		return
	}
	if u("MessageBoxW", hwnd, str("This optional mode requires an already installed Hunyuan3D-2.1 Paint GPU environment. It paints the existing mesh, with remesh disabled. Select its Python and pipeline file. On mismatch the original stays unchanged."), str("Neural paint existing mesh"), 0x24) != 6 {
		return
	}
	py, _ := choose(false, "Python executable (*.exe)|*.exe", "exe", "Select Hunyuan Paint environment python.exe")
	if py == "" {
		return
	}
	pipeline, _ := choose(false, "Python file (*.py)|*.py", "py", "Select Hunyuan hy3dpaint/textureGenPipeline.py")
	if pipeline == "" {
		return
	}
	if filepath.Base(pipeline) != "textureGenPipeline.py" {
		setStatus("Select textureGenPipeline.py")
		return
	}
	repo := filepath.Dir(filepath.Dir(pipeline))
	idx := max(0, min(refSelected, len(refs)-1))
	src := refs[idx].Source
	target := mesh.Clone()
	root, e := runtimeRoot()
	if e != nil {
		setStatus(e.Error())
		return
	}
	busy = true
	setStatus("Preparing existing-mesh paint...")
	go func() {
		m, n, e := runExistingPaint16(root, py, repo, src, target)
		results <- genResult{m, e, n, true}
		u("PostMessageW", hwnd, 0x8001, 0, 0)
	}()
}
func runExistingPaint16(root, py, repo, photo string, target Mesh) (Mesh, string, error) {
	progress := func(s string) {
		select {
		case aiUpdates <- s:
			u("PostMessageW", hwnd, 0x8002, 0, 0)
		default:
		}
	}
	if e := ensureRuntime(root, "import", progress); e != nil {
		return target, "", e
	}
	dir, e := os.MkdirTemp("", "PhotoForge-paint-")
	if e != nil {
		return target, "", e
	}
	defer os.RemoveAll(dir)
	input, output, data := filepath.Join(dir, "source.obj"), filepath.Join(dir, "painted.obj"), filepath.Join(dir, "mesh.json")
	if e = exportOBJ(target, input); e != nil {
		return target, "", e
	}
	log, e := os.Create(filepath.Join(root, "Paint_Last_Run.log"))
	if e != nil {
		return target, "", e
	}
	defer log.Close()
	run := func(exe string, args ...string) error {
		ctx, cancel := context.WithTimeout(context.Background(), 45*time.Minute)
		defer cancel()
		cmd := exec.CommandContext(ctx, exe, args...)
		hideConsole(cmd)
		cmd.Stdout = log
		cmd.Stderr = log
		cmd.Dir = dir
		return cmd.Run()
	}
	progress("Neural paint: GPU worker running; see Paint_Last_Run.log")
	if e = run(py, filepath.Join(root, "ai", "paint_existing.py"), "--repo", repo, "--mesh", input, "--image", photo, "--output", output); e != nil {
		return target, "", fmt.Errorf("Paint worker failed: %w (Paint_Last_Run.log)", e)
	}
	progress("Checking texture correspondence and exact original geometry")
	if e = run(filepath.Join(root, "ai", ".quality_env", "Scripts", "python.exe"), filepath.Join(root, "ai", "quality.py"), "--mode", "import", "--input", output, "--output", data, "--preserve-coordinates"); e != nil {
		return target, "", fmt.Errorf("Painted OBJ import failed: %w", e)
	}
	donor, e := readAI(data)
	if e != nil {
		return target, "", e
	}
	m, e := AttachPaintedMesh(target, donor)
	if e != nil {
		return target, "", e
	}
	return m, "Neural paint layer attached; original geometry retained", nil
}
