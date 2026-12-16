//go:build windows

package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"time"
)

type semanticResult18 struct {
	mesh    Mesh
	regions []Region17
	covered int
	err     error
}

var semanticDone18 = make(chan semanticResult18, 1)

func startSemantic18() {
	if busy || !studioReady() || len(mesh.F) == 0 {
		return
	}
	if len(studio.Regions) > 27 {
		setStatus("Free at least five region slots first")
		return
	}
	if u("MessageBoxW", hwnd, str("Experimental local human parsing: requires Python with torch, transformers and Pillow, plus a compatible local SegFormer safetensors model. Four rendered views are processed locally, no image upload. Unseen/uncertain faces remain unchanged. Continue?"), str("AI human region layers"), 0x24) != 6 {
		return
	}
	py, _ := choose(false, "Python executable (*.exe)|*.exe", "exe", "Choose Python with semantic model dependencies")
	if py == "" {
		return
	}
	cfg, _ := choose(false, "Model config (*.json)|*.json", "json", "Choose local model config.json")
	if cfg == "" {
		return
	}
	if filepath.Base(cfg) != "config.json" {
		setStatus("Choose config.json")
		return
	}
	root, e := runtimeRoot()
	if e != nil {
		setStatus(e.Error())
		return
	}
	stopStudio()
	regionMode17 = ""
	m := mesh.Clone()
	busy = true
	setStatus("Preparing four views for local human parsing...")
	go func() {
		r := semanticResult18{mesh: m}
		r.regions, r.covered, r.err = runSemantic18(root, py, filepath.Dir(cfg), m)
		semanticDone18 <- r
		u("PostMessageW", hwnd, 0x8004, 0, 0)
	}()
}
func runSemantic18(root, py, model string, m Mesh) ([]Region17, int, error) {
	if e := extractRuntimeAssets(root); e != nil {
		return nil, 0, e
	}
	dir, e := os.MkdirTemp("", "PhotoForge-semantic-")
	if e != nil {
		return nil, 0, e
	}
	defer os.RemoveAll(dir)
	views, e := PrepareSemantic18(m, dir)
	if e != nil {
		return nil, 0, e
	}
	log, e := os.Create(filepath.Join(root, "Semantic_Last_Run.log"))
	if e != nil {
		return nil, 0, e
	}
	defer log.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Minute)
	defer cancel()
	cmd := exec.CommandContext(ctx, py, filepath.Join(root, "ai", "semantic18.py"), "--model", model, "--folder", dir)
	hideConsole(cmd)
	cmd.Dir = dir
	cmd.Stdout = log
	cmd.Stderr = log
	cmd.Env = append(runtimeEnvironment(root), "HF_HUB_OFFLINE=1", "TRANSFORMERS_OFFLINE=1")
	if e = cmd.Run(); e != nil {
		return nil, 0, fmt.Errorf("Local segmentation failed: %w (Semantic_Last_Run.log)", e)
	}
	if e = ReadSemanticMasks18(dir, views); e != nil {
		return nil, 0, e
	}
	return SemanticRegions18(m, views)
}
func finishSemantic18() {
	r := <-semanticDone18
	busy = false
	if r.err != nil {
		setStatus(r.err.Error())
		return
	}
	if !reflect.DeepEqual(r.mesh, mesh) || !studioReady() {
		setStatus("Mesh changed; semantic result rejected")
		return
	}
	if len(r.regions) == 0 {
		setStatus("No confident human regions found; original unchanged")
		return
	}
	if len(studio.Regions)+len(r.regions) > 32 {
		setStatus("Region limit; result not applied")
		return
	}
	regionIndex17 = len(studio.Regions)
	studio.Regions = append(studio.Regions, r.regions...)
	panel = "studio15"
	studioPage = 6
	regionMode17 = ""
	setStatus(fmt.Sprintf("Added %d hidden AI masks; %d/%d faces labelled", len(r.regions), r.covered, len(mesh.F)))
}
