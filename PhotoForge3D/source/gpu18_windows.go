//go:build windows

package main

import (
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

var gpu18DLL = syscall.NewLazyDLL("opengl32.dll")
var gpu18Enabled = true
var gpu18State string
var gpu18 struct {
	win, dc, rc     uintptr
	fbo, tex, depth uint32
	w, h            int
	failed          bool
	ext             map[string]uintptr
	textures        map[[32]byte]uint32
}

type pixelFormat18 struct {
	Size, Version                                                                                                                                                                                                               uint16
	Flags                                                                                                                                                                                                                       uint32
	PixelType, ColorBits, RedBits, RedShift, GreenBits, GreenShift, BlueBits, BlueShift, AlphaBits, AlphaShift, AccumBits, AccumRed, AccumGreen, AccumBlue, AccumAlpha, DepthBits, StencilBits, AuxBuffers, LayerType, Reserved byte
	LayerMask, VisibleMask, DamageMask                                                                                                                                                                                          uint32
}

func gl18(n string, a ...uintptr) uintptr { r, _, _ := gpu18DLL.NewProc(n).Call(a...); return r }
func glExt18(n string, a ...uintptr) uintptr {
	r, _, _ := syscall.SyscallN(gpu18.ext[n], a...)
	return r
}
func glString18(p uintptr) string {
	if p == 0 {
		return ""
	}
	s := make([]byte, 0, 128)
	for i := 0; i < 512; i++ {
		v := *(*byte)(unsafe.Pointer(p + uintptr(i)))
		if v == 0 {
			break
		}
		s = append(s, v)
	}
	return string(s)
}
func closeGPU18() {
	if gpu18.rc != 0 {
		if gl18("wglMakeCurrent", gpu18.dc, gpu18.rc) != 0 && gpu18.ext != nil {
			if gpu18.fbo != 0 {
				glExt18("glDeleteFramebuffers", 1, ptr(&gpu18.fbo))
			}
			if gpu18.depth != 0 {
				glExt18("glDeleteRenderbuffers", 1, ptr(&gpu18.depth))
			}
			if gpu18.tex != 0 {
				gl18("glDeleteTextures", 1, ptr(&gpu18.tex))
			}
		}
		gl18("wglMakeCurrent", 0, 0)
		gl18("wglDeleteContext", gpu18.rc)
	}
	if gpu18.dc != 0 {
		u("ReleaseDC", gpu18.win, gpu18.dc)
	}
	if gpu18.win != 0 {
		u("DestroyWindow", gpu18.win)
	}
	gpu18.win, gpu18.dc, gpu18.rc = 0, 0, 0
	gpu18.fbo, gpu18.tex, gpu18.depth = 0, 0, 0
	gpu18.w, gpu18.h = 0, 0
	gpu18.ext = nil
	gpu18.textures = nil
}
func initGPU18() bool {
	if gpu18.failed {
		return false
	}
	if gpu18.rc != 0 {
		return gl18("wglMakeCurrent", gpu18.dc, gpu18.rc) != 0
	}
	fail := func() bool { closeGPU18(); gpu18.failed = true; return false }
	inst, _, _ := kernel.NewProc("GetModuleHandleW").Call(0)
	name := wide("PhotoForgeGPU18Offscreen")
	wc := wndclass{Size: uint32(unsafe.Sizeof(wndclass{})), Style: 0x20, Proc: syscall.NewCallback(func(h uintptr, m uint32, w, l uintptr) uintptr { return u("DefWindowProcW", h, uintptr(m), w, l) }), Instance: inst, Class: ptr(name)}
	if u("RegisterClassExW", ptr(&wc)) == 0 {
		return fail()
	}
	gpu18.win = u("CreateWindowExW", 0, ptr(name), str(""), 0x80000000, 0, 0, 8, 8, 0, 0, inst, 0)
	if gpu18.win == 0 {
		return fail()
	}
	gpu18.dc = u("GetDC", gpu18.win)
	if gpu18.dc == 0 {
		return fail()
	}
	p := pixelFormat18{Size: uint16(unsafe.Sizeof(pixelFormat18{})), Version: 1, Flags: 0x24, ColorBits: 24, DepthBits: 24}
	i := g("ChoosePixelFormat", gpu18.dc, ptr(&p))
	if i == 0 {
		return fail()
	}
	var actual pixelFormat18
	if g("DescribePixelFormat", gpu18.dc, i, unsafe.Sizeof(actual), ptr(&actual)) == 0 || actual.Flags&0x40 != 0 || g("SetPixelFormat", gpu18.dc, i, ptr(&p)) == 0 {
		return fail()
	}
	gpu18.rc = gl18("wglCreateContext", gpu18.dc)
	if gpu18.rc == 0 || gl18("wglMakeCurrent", gpu18.dc, gpu18.rc) == 0 {
		return fail()
	}
	renderer := strings.ToLower(glString18(gl18("glGetString", 0x1f01)))
	if renderer == "" || strings.Contains(renderer, "gdi generic") || strings.Contains(renderer, "llvmpipe") || strings.Contains(renderer, "software") {
		return fail()
	}
	gpu18.ext = map[string]uintptr{}
	for _, n := range []string{"glGenFramebuffers", "glBindFramebuffer", "glDeleteFramebuffers", "glCheckFramebufferStatus", "glFramebufferTexture2D", "glGenRenderbuffers", "glBindRenderbuffer", "glRenderbufferStorage", "glFramebufferRenderbuffer", "glDeleteRenderbuffers"} {
		s := append([]byte(n), 0)
		a := gl18("wglGetProcAddress", ptr(&s[0]))
		runtime.KeepAlive(s)
		if a <= 3 || a == ^uintptr(0) {
			gpu18.ext = nil
			return fail()
		}
		gpu18.ext[n] = a
	}
	return true
}
func targetGPU18(w, h int) bool {
	if gpu18.w == w && gpu18.h == h && gpu18.fbo != 0 {
		return true
	}
	if gpu18.fbo != 0 {
		glExt18("glDeleteFramebuffers", 1, ptr(&gpu18.fbo))
		glExt18("glDeleteRenderbuffers", 1, ptr(&gpu18.depth))
		gl18("glDeleteTextures", 1, ptr(&gpu18.tex))
	}
	glExt18("glGenFramebuffers", 1, ptr(&gpu18.fbo))
	glExt18("glBindFramebuffer", 0x8d40, uintptr(gpu18.fbo))
	gl18("glGenTextures", 1, ptr(&gpu18.tex))
	gl18("glBindTexture", 0x0de1, uintptr(gpu18.tex))
	gl18("glTexParameteri", 0x0de1, 0x2801, 0x2600)
	gl18("glTexParameteri", 0x0de1, 0x2800, 0x2600)
	gl18("glTexImage2D", 0x0de1, 0, 0x8058, uintptr(w), uintptr(h), 0, 0x1908, 0x1401, 0)
	glExt18("glFramebufferTexture2D", 0x8d40, 0x8ce0, 0x0de1, uintptr(gpu18.tex), 0)
	glExt18("glGenRenderbuffers", 1, ptr(&gpu18.depth))
	glExt18("glBindRenderbuffer", 0x8d41, uintptr(gpu18.depth))
	glExt18("glRenderbufferStorage", 0x8d41, 0x81a6, uintptr(w), uintptr(h))
	glExt18("glFramebufferRenderbuffer", 0x8d40, 0x8d00, 0x8d41, uintptr(gpu18.depth))
	if glExt18("glCheckFramebufferStatus", 0x8d40) != 0x8cd5 {
		return false
	}
	gpu18.w, gpu18.h = w, h
	return true
}
func drawArraysGPU18(mode uintptr, v []gpuVertex18) {
	if len(v) == 0 {
		return
	}
	gl18("glVertexPointer", 3, 0x1406, 24, ptr(&v[0].X))
	gl18("glColorPointer", 3, 0x1406, 24, ptr(&v[0].R))
	gl18("glDrawArrays", mode, 0, uintptr(len(v)))
	runtime.KeepAlive(v)
}
func viewportRender18(m Mesh, c Camera, w, h int, wire, photo, edit bool, selected int) []uint32 {
	gpu18State = "CPU"
	if !gpu18Enabled || !GPU18Eligible(m, wire, photo, edit) {
		return Render(m, c, w, h, wire, photo, edit, selected)
	}
	uv, batches, ok := gpuTextureBatches18(m, c, photo)
	if !ok {
		return Render(m, c, w, h, wire, photo, edit, selected)
	}
	if initGPU18() {
		if targetGPU18(w, h) {
			glExt18("glBindFramebuffer", 0x8d40, uintptr(gpu18.fbo))
			gl18("glViewport", 0, 0, uintptr(w), uintptr(h))
			gl18("glClear", 0x4100)
			gl18("glEnableClientState", 0x8074)
			gl18("glEnableClientState", 0x8076)
			gl18("glDisable", 0x0b71)
			bg, grid, verts := gpuGeometry18(m, c, w, h, photo)
			drawArraysGPU18(4, bg)
			drawArraysGPU18(1, grid)
			gl18("glEnable", 0x0b71)
			if len(verts) != len(uv) || !drawTextureBatchesGPU18(m, verts, uv, batches) {
				gl18("glDisable", 0x0de1)
				gl18("glDisableClientState", 0x8078)
				gl18("glDisableClientState", 0x8074)
				gl18("glDisableClientState", 0x8076)
				gl18("wglMakeCurrent", 0, 0)
				return Render(m, c, w, h, wire, photo, edit, selected)
			}
			gl18("glDisableClientState", 0x8074)
			gl18("glDisableClientState", 0x8076)
			p := make([]uint32, w*h)
			gl18("glReadPixels", 0, 0, uintptr(w), uintptr(h), 0x80e1, 0x1401, ptr(&p[0]))
			if gl18("glGetError") == 0 {
				for y := 0; y < h/2; y++ {
					for x := 0; x < w; x++ {
						i, j := y*w+x, (h-1-y)*w+x
						p[i], p[j] = p[j], p[i]
					}
				}
				gl18("wglMakeCurrent", 0, 0)
				gpu18State = "GPU"
				return p
			}
		}
		closeGPU18()
		gpu18.failed = true
	}
	return Render(m, c, w, h, wire, photo, edit, selected)
}
