package main

import (
	"crypto/sha256"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestRuntimeReuseWithoutNetwork(t *testing.T) {
	root := t.TempDir()
	py := filepath.Join(root, "ai", ".quality_env", "Scripts", "python.exe")
	if e := os.MkdirAll(filepath.Dir(py), 0700); e != nil {
		t.Fatal(e)
	}
	if e := os.WriteFile(py, []byte("#!/bin/sh\nexit 0\n"), 0700); e != nil {
		t.Fatal(e)
	}
	var messages []string
	if e := ensureRuntime(root, "shape", func(s string) { messages = append(messages, s) }); e != nil {
		t.Fatal(e)
	}
	if !strings.Contains(strings.Join(messages, " "), "cached") {
		t.Fatal(messages)
	}
	if _, e := os.Stat(filepath.Join(root, "tools")); !os.IsNotExist(e) {
		t.Fatal("unexpected tool download")
	}
}

// Simulate an already verified uv binary to test the whole orchestration without network.
func TestAutoInstallAndRepairFlow(t *testing.T) {
	root := t.TempDir()
	uv := filepath.Join(root, "tools", uvVersion, "uv.exe")
	if e := os.MkdirAll(filepath.Dir(uv), 0700); e != nil {
		t.Fatal(e)
	}
	fake := []byte(`#!/bin/sh
case "$2" in
 venv)
  for last do :; done
  mkdir -p "$last/Scripts"
  printf '#!/bin/sh\n[ -f "$(dirname "$0")/../installed" ]\n' > "$last/Scripts/python.exe"
  chmod +x "$last/Scripts/python.exe"
  ;;
 pip) touch "$PWD/ai/.quality_env/installed";;
 *) exit 2;;
esac
`)
	if e := os.WriteFile(uv, fake, 0700); e != nil {
		t.Fatal(e)
	}
	if e := os.WriteFile(uv+".sha256", []byte(fmt.Sprintf("%x", sha256.Sum256(fake))), 0600); e != nil {
		t.Fatal(e)
	}
	keep := filepath.Join(root, "my-project.pf3d")
	if e := os.WriteFile(keep, []byte("keep"), 0600); e != nil {
		t.Fatal(e)
	}
	var messages []string
	progress := func(s string) { messages = append(messages, s) }
	if e := ensureRuntime(root, "shape", progress); e != nil {
		b, _ := os.ReadFile(filepath.Join(root, "Runtime_Setup.log"))
		t.Fatal(e, string(b))
	}
	if !strings.Contains(strings.Join(messages, " "), "Continuing automatically") {
		t.Fatal(messages)
	}
	messages = nil
	if e := ensureRuntime(root, "import", progress); e != nil {
		t.Fatal(e)
	}
	if !strings.Contains(strings.Join(messages, " "), "cached") {
		t.Fatal(messages)
	}
	if e := os.Remove(filepath.Join(root, "ai", ".quality_env", "installed")); e != nil {
		t.Fatal(e)
	}
	messages = nil
	if e := ensureRuntime(root, "color", progress); e != nil {
		t.Fatal(e)
	}
	if !strings.Contains(strings.Join(messages, " "), "Continuing automatically") {
		t.Fatal(messages)
	}
	if b, e := os.ReadFile(keep); e != nil || string(b) != "keep" {
		t.Fatal("user project touched")
	}
}
