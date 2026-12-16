package main

import (
	"archive/zip"
	"bytes"
	"context"
	"crypto/sha256"
	"embed"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

//go:embed runtime_assets/*
var runtimeAssets embed.FS

const uvVersion = "0.9.26"
const uvURL = "https://github.com/astral-sh/uv/releases/download/" + uvVersion + "/uv-x86_64-pc-windows-msvc.zip"
const uvSHA = "eb02fd95d8e0eed462b4a67ecdd320d865b38c560bffcda9a0b87ec944bdf036"
const qualityProbe = "import sys,struct,numpy,PIL,trimesh,gradio_client; assert sys.version_info[:2]==(3,11) and struct.calcsize('P')==8; assert numpy.__version__=='1.26.4'"
const localProbe = "import sys,struct,numpy,torch,rembg,onnxruntime; assert sys.version_info[:2]==(3,11) and struct.calcsize('P')==8; assert numpy.__version__=='1.26.4'"

var runtimeMu sync.Mutex

func runtimeRoot() (string, error) {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		var e error
		base, e = os.UserConfigDir()
		if e != nil {
			return "", e
		}
	}
	if !filepath.IsAbs(base) {
		return "", errors.New("Invalid user app-data directory")
	}
	return filepath.Join(base, "PhotoForge3D"), nil
}
func writeIfChanged(path string, b []byte) error {
	if old, e := os.ReadFile(path); e == nil && bytes.Equal(old, b) {
		return nil
	}
	if e := os.MkdirAll(filepath.Dir(path), 0700); e != nil {
		return e
	}
	t, e := os.CreateTemp(filepath.Dir(path), ".pf-write-")
	if e != nil {
		return e
	}
	defer os.Remove(t.Name())
	if _, e = t.Write(b); e != nil {
		t.Close()
		return e
	}
	if e = t.Close(); e != nil {
		return e
	}
	return os.Rename(t.Name(), path)
}
func extractRuntimeAssets(root string) error {
	entries, e := runtimeAssets.ReadDir("runtime_assets")
	if e != nil {
		return e
	}
	for _, x := range entries {
		if x.IsDir() {
			continue
		}
		b, e := runtimeAssets.ReadFile("runtime_assets/" + x.Name())
		if e != nil {
			return e
		}
		if e = writeIfChanged(filepath.Join(root, "ai", x.Name()), b); e != nil {
			return e
		}
	}
	return nil
}
func runtimeEnvironment(root string) []string {
	env := []string{}
	for _, v := range os.Environ() {
		k := strings.ToUpper(strings.SplitN(v, "=", 2)[0])
		if strings.HasPrefix(k, "UV_") || strings.HasPrefix(k, "PIP_") || strings.HasPrefix(k, "PYTHON") || k == "VIRTUAL_ENV" || k == "HF_HUB_OFFLINE" || k == "HF_HOME" || k == "U2NET_HOME" {
			continue
		}
		env = append(env, v)
	}
	return append(env, "UV_CACHE_DIR="+filepath.Join(root, "uv-cache"), "UV_PYTHON_INSTALL_DIR="+filepath.Join(root, "python"), "UV_PYTHON_BIN_DIR="+filepath.Join(root, "bin"), "UV_NO_MODIFY_PATH=1", "UV_NO_PROGRESS=1", "PYTHONUTF8=1", "PYTHONNOUSERSITE=1", "HF_HOME="+filepath.Join(root, "ai", "cache", "hf"), "U2NET_HOME="+filepath.Join(root, "ai", "cache", "rembg"))
}
func runSetupCommand(root string, log io.Writer, limit time.Duration, exe string, args ...string) error {
	ctx, cancel := context.WithTimeout(context.Background(), limit)
	defer cancel()
	c := exec.CommandContext(ctx, exe, args...)
	c.Dir = root
	c.Env = runtimeEnvironment(root)
	c.Stdout = log
	c.Stderr = log
	hideConsole(c)
	fmt.Fprintln(log, "Running", filepath.Base(exe), strings.Join(args, " "))
	e := c.Run()
	if ctx.Err() != nil {
		return ctx.Err()
	}
	return e
}
func fetchUV(root string, progress func(string)) (string, error) {
	dir := filepath.Join(root, "tools", uvVersion)
	target := filepath.Join(dir, "uv.exe")
	// The digest of the extracted file is recorded after checking the pinned archive.
	marker := target + ".sha256"
	if b, e := os.ReadFile(target); e == nil {
		if h, e := os.ReadFile(marker); e == nil && string(h) == fmt.Sprintf("%x", sha256.Sum256(b)) {
			return target, nil
		}
	}
	progress("First-time setup: downloading runtime manager...")
	client := &http.Client{Timeout: 5 * time.Minute}
	r, e := client.Get(uvURL)
	if e != nil {
		return "", e
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return "", fmt.Errorf("Runtime download HTTP %d", r.StatusCode)
	}
	const maxSize = 64 << 20
	b, e := io.ReadAll(io.LimitReader(r.Body, maxSize+1))
	if e != nil {
		return "", e
	}
	if len(b) > maxSize {
		return "", errors.New("Runtime archive too large")
	}
	exe, e := verifiedUV(b, uvSHA)
	if e != nil {
		return "", e
	}
	if e = writeIfChanged(target, exe); e != nil {
		return "", e
	}
	if e = writeIfChanged(marker, []byte(fmt.Sprintf("%x", sha256.Sum256(exe)))); e != nil {
		return "", e
	}
	return target, nil
}
func verifiedUV(b []byte, want string) ([]byte, error) {
	if fmt.Sprintf("%x", sha256.Sum256(b)) != want {
		return nil, errors.New("Runtime download checksum mismatch")
	}
	z, e := zip.NewReader(bytes.NewReader(b), int64(len(b)))
	if e != nil {
		return nil, e
	}
	for _, f := range z.File {
		if filepath.Base(f.Name) != "uv.exe" || f.FileInfo().IsDir() {
			continue
		}
		r, e := f.Open()
		if e != nil {
			return nil, e
		}
		data, e := io.ReadAll(io.LimitReader(r, (64<<20)+1))
		r.Close()
		if e != nil {
			return nil, e
		}
		if len(data) > 64<<20 || len(data) < 2 || string(data[:2]) != "MZ" {
			return nil, errors.New("Invalid runtime executable")
		}
		return data, nil
	}
	return nil, errors.New("Runtime archive has no uv.exe")
}

// A ready environment is reused only after a real import probe. Failed setups
// are retryable and never modify global Python or the user's saved models.
func ensureRuntime(root, mode string, progress func(string)) error {
	runtimeMu.Lock()
	defer runtimeMu.Unlock()
	if e := os.MkdirAll(root, 0700); e != nil {
		return e
	}
	unlock, e := lockRuntime(root)
	if e != nil {
		return e
	}
	defer unlock()
	if e = extractRuntimeAssets(root); e != nil {
		return e
	}
	logPath := filepath.Join(root, "Runtime_Setup.log")
	log, e := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0600)
	if e != nil {
		return e
	}
	defer log.Close()
	fail := func(step string, e error) error {
		fmt.Fprintln(log, "FAILED", step, e)
		return fmt.Errorf("%s failed: %v. Open runtime folder for Runtime_Setup.log", step, e)
	}
	local := mode == "local"
	name := ".quality_env"
	probe := qualityProbe
	if local {
		name = ".venv"
		probe = localProbe
	}
	dir := filepath.Join(root, "ai", name)
	py := filepath.Join(dir, "Scripts", "python.exe")
	check := func() bool { return runSetupCommand(root, log, 90*time.Second, py, "-I", "-c", probe) == nil }
	// The local backend also needs cached weights and upstream sources.
	marker := filepath.Join(root, "ai", "local-assets-v1.ready")
	assetsReady := func() bool {
		_, e := os.Stat(marker)
		if e != nil {
			return false
		}
		_, e = os.Stat(filepath.Join(root, "ai", "TripoSR", "tsr", "system.py"))
		return e == nil
	}
	ready := check()
	if ready && (!local || assetsReady()) {
		progress("Runtime ready (cached)")
		return nil
	}
	progress("Preparing AI runtime automatically...")
	if !ready {
		uv, e := fetchUV(root, progress)
		if e != nil {
			return fail("Download runtime manager", e)
		}
		// Only the app-owned environment may be rebuilt, never system Python.
		if e = os.RemoveAll(dir); e != nil {
			return fail("Repair environment", e)
		}
		progress("Installing private Python 3.11 environment...")
		if e = runSetupCommand(root, log, 15*time.Minute, uv, "--no-config", "venv", "--python", "3.11", "--managed-python", dir); e != nil {
			return fail("Python setup", e)
		}
		if local {
			progress("Downloading local CPU inference libraries...")
			if e = runSetupCommand(root, log, 45*time.Minute, uv, "--no-config", "pip", "install", "--python", py, "--index-url", "https://download.pytorch.org/whl/cpu", "torch==2.5.1"); e != nil {
				return fail("PyTorch setup", e)
			}
		}
		progress("Installing AI dependencies...")
		req := "quality_requirements.txt"
		if local {
			req = "requirements.txt"
		}
		if e = runSetupCommand(root, log, 45*time.Minute, uv, "--no-config", "pip", "install", "--python", py, "--index-url", "https://pypi.org/simple", "-r", filepath.Join(root, "ai", req)); e != nil {
			return fail("Dependency setup", e)
		}
		if !check() {
			return fail("Dependency verification", errors.New("Python import probe failed"))
		}
	}
	if local && !assetsReady() {
		progress("Downloading local AI models (large first-time download)...")
		if e = runSetupCommand(root, log, 90*time.Minute, py, "-u", filepath.Join(root, "ai", "setup.py")); e != nil {
			return fail("Model setup", e)
		}
		if e = writeIfChanged(marker, []byte("ready")); e != nil {
			return fail("Model state", e)
		}
	}
	progress("Runtime ready. Continuing automatically...")
	return nil
}
