package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestRuntimeRootStable(t *testing.T) {
	base := t.TempDir()
	t.Setenv("LOCALAPPDATA", base)
	r, e := runtimeRoot()
	if e != nil || r != filepath.Join(base, "PhotoForge3D") {
		t.Fatal(r, e)
	}
	t.Setenv("LOCALAPPDATA", "relative")
	if _, e = runtimeRoot(); e == nil {
		t.Fatal("accepted relative directory")
	}
}
func TestEmbeddedRuntimeAssets(t *testing.T) {
	r := t.TempDir()
	if e := extractRuntimeAssets(r); e != nil {
		t.Fatal(e)
	}
	for _, n := range []string{"quality.py", "generate.py", "setup.py", "mesh_bridge.py", "torchmcubes.py", "requirements.txt", "quality_requirements.txt"} {
		b, e := os.ReadFile(filepath.Join(r, "ai", n))
		if e != nil || len(b) == 0 {
			t.Fatal(n, e)
		}
	}
	p := filepath.Join(r, "ai", "quality.py")
	before, _ := os.Stat(p)
	if e := extractRuntimeAssets(r); e != nil {
		t.Fatal(e)
	}
	after, _ := os.Stat(p)
	if !before.ModTime().Equal(after.ModTime()) {
		t.Fatal("unchanged scripts rewritten")
	}
	if e := os.WriteFile(p, []byte("damaged"), 0600); e != nil {
		t.Fatal(e)
	}
	if e := extractRuntimeAssets(r); e != nil {
		t.Fatal(e)
	}
	b, _ := os.ReadFile(p)
	if string(b) == "damaged" {
		t.Fatal("did not repair script")
	}
}
func TestVerifiedUV(t *testing.T) {
	var b bytes.Buffer
	z := zip.NewWriter(&b)
	f, e := z.Create("folder/uv.exe")
	if e != nil {
		t.Fatal(e)
	}
	f.Write([]byte("MZsample"))
	z.Close()
	sum := fmt.Sprintf("%x", sha256.Sum256(b.Bytes()))
	got, e := verifiedUV(b.Bytes(), sum)
	if e != nil || string(got) != "MZsample" {
		t.Fatal(got, e)
	}
	if _, e = verifiedUV(b.Bytes(), strings.Repeat("0", 64)); e == nil {
		t.Fatal("accepted incorrect digest")
	}
}
func TestRuntimeEnvIsolation(t *testing.T) {
	t.Setenv("PYTHONPATH", "bad")
	t.Setenv("UV_INDEX_URL", "bad")
	t.Setenv("PIP_INDEX_URL", "bad")
	t.Setenv("HF_HUB_OFFLINE", "1")
	r := t.TempDir()
	e := strings.Join(runtimeEnvironment(r), "\n")
	for _, bad := range []string{"PYTHONPATH=bad", "UV_INDEX_URL=bad", "PIP_INDEX_URL=bad", "HF_HUB_OFFLINE=1"} {
		if strings.Contains(e, bad) {
			t.Fatal(bad)
		}
	}
	if !strings.Contains(e, "UV_PYTHON_INSTALL_DIR="+filepath.Join(r, "python")) {
		t.Fatal("missing private runtime")
	}
}
func TestSetupCommandFailureLogged(t *testing.T) {
	r := t.TempDir()
	var log bytes.Buffer
	e := runSetupCommand(r, &log, time.Second, filepath.Join(r, "missing.exe"))
	if e == nil || !strings.Contains(log.String(), "missing.exe") {
		t.Fatal(e, log.String())
	}
}
