package main

import (
	"bytes"
	"crypto/sha256"
	"image"
	"image/color"
)

const gpuTexturePixels18 = 16 * 1024 * 1024
const gpuTextureCount18 = 8
const gpuBatchLimit18 = 2048

// CPU sampling wraps coordinates outside the atlas. Keep those faces on the
// CPU rather than silently altering seams or texture transforms.
func gpuUVEligible18(m Mesh) bool {
	if len(m.UV) == 0 {
		return true
	}
	if len(m.UV) != len(m.F) {
		return false
	}
	seen := map[int]bool{}
	for _, q := range m.UV {
		if q.Texture == -1 {
			continue
		}
		if q.Texture < 0 || q.Texture >= len(m.Textures) {
			return false
		}
		seen[q.Texture] = true
		if len(seen) > gpuTextureCount18 {
			return false
		}
		for _, p := range q.Points {
			if !finite(p.U) || !finite(p.V) || p.U < 0 || p.U > 1 || p.V < 0 || p.V > 1 {
				return false
			}
		}
	}
	total := 0
	for i := range seen {
		cfg, _, e := image.DecodeConfig(bytes.NewReader(m.Textures[i]))
		if e != nil || cfg.Width < 1 || cfg.Height < 1 || cfg.Width > 4096 || cfg.Height > 4096 {
			return false
		}
		total += cfg.Width * cfg.Height
		if total > gpuTexturePixels18 {
			return false
		}
	}
	return true
}

type gpuUV18 struct{ U, V float32 }
type gpuBatch18 struct{ Texture, First, Count int }

// Maintain original visible-face order and separate consecutive texture runs.
// This also preserves the original depth tie order on coincident faces.
func gpuTextureBatches18(m Mesh, c Camera, photo bool) ([]gpuUV18, []gpuBatch18, bool) {
	if photo && !gpuUVEligible18(m) {
		return nil, nil, false
	}
	_, _, o := basis(c.Yaw, c.Pitch)
	uv := make([]gpuUV18, 0, len(m.F)*3)
	batches := []gpuBatch18{}
	for i, f := range m.F {
		if faceNormal(m, f).dot(o) <= 0 {
			continue
		}
		id := -1
		var q FaceUV
		if photo && len(m.UV) == len(m.F) {
			q = m.UV[i]
			id = q.Texture
		}
		if len(batches) == 0 || batches[len(batches)-1].Texture != id {
			if len(batches) >= gpuBatchLimit18 {
				return nil, nil, false
			}
			batches = append(batches, gpuBatch18{id, len(uv), 0})
		}
		batches[len(batches)-1].Count += 3
		for k := 0; k < 3; k++ {
			p := gpuUV18{}
			if id >= 0 {
				p = gpuUV18{float32(q.Points[k].U), float32(1 - q.Points[k].V)}
			}
			uv = append(uv, p)
		}
	}
	return uv, batches, true
}

func gpuTextureKey18(b []byte) [32]byte { return sha256.Sum256(b) }

// Match sampleTexture's straight RGB values, including transparent texels.
// Alpha is ignored by both previews; do not premultiply the uploaded image.
func gpuRGBA18(im image.Image) []byte {
	b := im.Bounds()
	p := make([]byte, b.Dx()*b.Dy()*4)
	for y := 0; y < b.Dy(); y++ {
		for x := 0; x < b.Dx(); x++ {
			c := color.NRGBAModel.Convert(im.At(x+b.Min.X, y+b.Min.Y)).(color.NRGBA)
			i := (y*b.Dx()+x)*4
			p[i], p[i+1], p[i+2], p[i+3] = c.R, c.G, c.B, 255
		}
	}
	return p
}
