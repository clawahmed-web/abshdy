//go:build windows

package main

import (
	"path/filepath"
	"runtime"
	"testing"
)

func Test18NativeLoadedPreview(t *testing.T) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	defer closeGPU18()
	pr := loadedFixture18(t, filepath.Join(t.TempDir(), "native.pf3d"))
	old := gpu18Enabled
	defer func() { gpu18Enabled = old }()
	for _, auto := range []bool{false, true} {
		gpu18Enabled = auto
		for i := range fixtureColors18 {
			c := Camera{Yaw: float64(i*90), Zoom: 1}
			p := viewportRender18(pr.Mesh, c, 160, 160, false, true, false, -1)
			assertFixturePixel18(t, p, i)
			t.Logf("auto=%t view=%d backend=%s", auto, i, gpu18State)
		}
	}
}
