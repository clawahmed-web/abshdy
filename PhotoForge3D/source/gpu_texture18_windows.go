//go:build windows

package main

import "runtime"

// The context owns uploaded texture IDs. Keep only the textures in the current
// view and reuse unchanged content between frames. Closing the context frees all.
func drawTextureBatchesGPU18(m Mesh, verts []gpuVertex18, uv []gpuUV18, batches []gpuBatch18) bool {
	if gpu18.textures == nil {
		gpu18.textures = map[[32]byte]uint32{}
	}
	keys := map[int][32]byte{}
	used := map[[32]byte]bool{}
	for _, b := range batches {
		if b.Texture < 0 {
			continue
		}
		if _, ok := keys[b.Texture]; !ok {
			k := gpuTextureKey18(m.Textures[b.Texture])
			keys[b.Texture] = k
			used[k] = true
		}
	}
	for k, id := range gpu18.textures {
		if !used[k] {
			gl18("glDeleteTextures", 1, ptr(&id))
			delete(gpu18.textures, k)
		}
	}
	for i, k := range keys {
		if gpu18.textures[k] != 0 {
			continue
		}
		im := cachedTexture(m.Textures[i])
		if im == nil {
			return false
		}
		pixels := gpuRGBA18(im)
		var id uint32
		gl18("glGenTextures", 1, ptr(&id))
		if id == 0 {
			return false
		}
		gl18("glBindTexture", 0x0de1, uintptr(id))
		gl18("glTexParameteri", 0x0de1, 0x2801, 0x2600)
		gl18("glTexParameteri", 0x0de1, 0x2800, 0x2600)
		gl18("glTexParameteri", 0x0de1, 0x2802, 0x812f)
		gl18("glTexParameteri", 0x0de1, 0x2803, 0x812f)
		gl18("glTexImage2D", 0x0de1, 0, 0x8058, uintptr(im.Bounds().Dx()), uintptr(im.Bounds().Dy()), 0, 0x1908, 0x1401, ptr(&pixels[0]))
		runtime.KeepAlive(pixels)
		if gl18("glGetError") != 0 {
			gl18("glDeleteTextures", 1, ptr(&id))
			return false
		}
		gpu18.textures[k] = id
	}
	for _, b := range batches {
		v := verts[b.First : b.First+b.Count]
		if b.Texture < 0 {
			gl18("glDisable", 0x0de1)
			gl18("glDisableClientState", 0x8078)
		} else {
			gl18("glEnable", 0x0de1)
			gl18("glBindTexture", 0x0de1, uintptr(gpu18.textures[keys[b.Texture]]))
			gl18("glTexEnvi", 0x2300, 0x2200, 0x2100) // MODULATE with vertex lighting
			gl18("glEnableClientState", 0x8078)
			gl18("glTexCoordPointer", 2, 0x1406, 8, ptr(&uv[b.First].U))
		}
		drawArraysGPU18(4, v)
	}
	gl18("glDisable", 0x0de1)
	gl18("glDisableClientState", 0x8078)
	runtime.KeepAlive(uv)
	runtime.KeepAlive(verts)
	return gl18("glGetError") == 0
}
