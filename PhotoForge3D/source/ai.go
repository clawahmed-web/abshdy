package main

import (
	"bufio"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

func validateAI(m Mesh) error {
	if e := ValidateModifiers(m.Modifiers); e != nil {
		return e
	}
	if err := m.Surface.validate(len(m.F)); err != nil {
		return err
	}
	if err := validateLayers(m.Layers); err != nil {
		return err
	}
	if len(m.V) < 4 || len(m.V) > 2000000 || len(m.F) < 4 || len(m.F) > 4000000 {
		return errors.New("Invalid AI mesh size")
	}
	for _, v := range m.V {
		for _, x := range []float64{v.X, v.Y, v.Z} {
			if math.IsNaN(x) || math.IsInf(x, 0) || math.Abs(x) > 1000 {
				return errors.New("Invalid AI mesh coordinate")
			}
		}
	}
	if len(m.UV) != 0 && len(m.UV) != len(m.F) {
		return errors.New("Invalid UV array")
	}
	for _, uv := range m.UV {
		if uv.Texture < -1 || uv.Texture >= len(m.Textures) {
			return errors.New("Invalid texture index")
		}
		for _, p := range uv.Points {
			if math.IsNaN(p.U) || math.IsNaN(p.V) || math.IsInf(p.U, 0) || math.IsInf(p.V, 0) {
				return errors.New("Invalid UV coordinates")
			}
		}
	}
	for _, f := range m.F {
		if f.A < 0 || f.B < 0 || f.C < 0 || f.A >= len(m.V) || f.B >= len(m.V) || f.C >= len(m.V) || f.A == f.B || f.A == f.C || f.B == f.C {
			return errors.New("Invalid AI triangle")
		}
	}
	return nil
}
func readAI(path string) (Mesh, error) {
	var m Mesh
	f, e := os.Open(path)
	if e != nil {
		return m, e
	}
	defer f.Close()
	if e = json.NewDecoder(io.LimitReader(f, 512<<20)).Decode(&m); e != nil {
		return m, e
	}
	return m, validateAI(m)
}
func aiResolution(n int) int {
	if n >= 160 {
		return 160
	}
	if n >= 128 {
		return 128
	}
	return 96
}
func runAI(root, photo string, n int, progress func(string)) (Mesh, error) {
	return runEngine(root, photo, n, "local", progress)
}
func runEngine(root, photo string, n int, mode string, progress func(string)) (Mesh, error) {
	var empty Mesh
	py := filepath.Join(root, "ai", ".venv", "Scripts", "python.exe")
	script := filepath.Join(root, "ai", "generate.py")
	if mode != "local" {
		py = filepath.Join(root, "ai", ".quality_env", "Scripts", "python.exe")
		script = filepath.Join(root, "ai", "quality.py")
	}
	if _, e := os.Stat(py); e != nil {
		return empty, errors.New("Runtime unavailable. Retry Generate to prepare it automatically.")
	}
	if _, e := os.Stat(photo); e != nil {
		return empty, errors.New("Original photo missing. Re-add the image.")
	}
	abs, e := filepath.Abs(photo)
	if e != nil {
		return empty, e
	}
	job, e := os.MkdirTemp("", "PhotoForgeAI-")
	if e != nil {
		return empty, e
	}
	defer os.RemoveAll(job)
	output := filepath.Join(job, "mesh.json")
	logPath := filepath.Join(root, "AI_Last_Run.log")
	_ = os.Remove(logPath + ".previous")
	_ = os.Rename(logPath, logPath+".previous")
	log, e := os.Create(logPath)
	if e != nil {
		return empty, e
	}
	defer log.Close()
	cmd := exec.Command(py, "-u", script, "--image", abs, "--output", output, "--resolution", fmt.Sprint(aiResolution(n)), "--device", "auto")
	if mode != "local" {
		assets := filepath.Join(root, "Generated_Assets")
		if e = os.MkdirAll(assets, 0755); e != nil {
			return empty, e
		}
		asset := filepath.Join(assets, filepath.Base(job)+".glb")
		cmd = exec.Command(py, "-u", script, "--mode", mode, "--input", abs, "--output", output, "--asset", asset, "--resolution", fmt.Sprint(n))
	}
	cmd.Dir = root
	cmd.Env = runtimeEnvironment(root)
	if mode == "local" {
		cmd.Env = append(cmd.Env, "HF_HUB_OFFLINE=1")
	} else {
		cmd.Env = append(cmd.Env, "HF_HUB_OFFLINE=0")
	}
	hideConsole(cmd)
	rd, wr, e := os.Pipe()
	if e != nil {
		return empty, e
	}
	defer rd.Close()
	cmd.Stdout = wr
	cmd.Stderr = wr
	if e = cmd.Start(); e != nil {
		wr.Close()
		return empty, e
	}
	wr.Close()
	sc := bufio.NewScanner(rd)
	sc.Buffer(make([]byte, 4096), 1024*1024)
	last := ""
	for sc.Scan() {
		line := sc.Text()
		fmt.Fprintln(log, line)
		if strings.HasPrefix(line, "PHOTOFORGE: ") {
			last = strings.TrimPrefix(line, "PHOTOFORGE: ")
			progress(last)
		}
	}
	if sc.Err() != nil {
		_ = cmd.Process.Kill()
		_ = cmd.Wait()
		return empty, sc.Err()
	}
	if e = cmd.Wait(); e != nil {
		if strings.HasPrefix(last, "ERROR:") {
			return empty, fmt.Errorf("AI failed: %s (see AI_Last_Run.log)", strings.TrimPrefix(last, "ERROR: "))
		}
		return empty, fmt.Errorf("AI process failed: %v. See AI_Last_Run.log", e)
	}
	m, e := readAI(output)
	if e != nil {
		return empty, fmt.Errorf("AI output invalid: %w", e)
	}
	return m, nil
}
