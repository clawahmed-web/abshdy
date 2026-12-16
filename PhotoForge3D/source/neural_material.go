package main

import (
	"bytes"
	"errors"
	"image"
	"math"
)

// A successful neural-material response must contain a real, decodable UV atlas
// covering most triangles. Plain gray meshes and photo fallback are not accepted.
func RequireNeuralTexture(m Mesh) error {
	if e := validateAI(m); e != nil {
		return e
	}
	if len(m.Textures) == 0 || len(m.UV) != len(m.F) {
		return errors.New("AI returned no UV texture maps")
	}
	var hasColorVariation bool
	for _, tex := range m.Textures {
		cfg, _, e := image.DecodeConfig(bytes.NewReader(tex))
		if e != nil || cfg.Width < 16 || cfg.Height < 16 || cfg.Width > 4096 || cfg.Height > 4096 {
			return errors.New("Invalid AI texture image")
		}
		im, _, e := image.Decode(bytes.NewReader(tex))
		if e != nil {
			return errors.New("AI texture could not be decoded")
		}
		b := im.Bounds()
		for y := b.Min.Y; y < b.Max.Y; y += max(1, b.Dy()/64) {
			for x := b.Min.X; x < b.Max.X; x += max(1, b.Dx()/64) {
				r, g, bl, a := im.At(x, y).RGBA()
				if a > 32768 && max(r, max(g, bl))-min(r, min(g, bl)) > 2048 {
					hasColorVariation = true
				}
			}
		}
	}
	if !hasColorVariation {
		return errors.New("AI returned grayscale or blank texture; no colored model was produced")
	}
	covered := 0
	for _, uv := range m.UV {
		p, q, r := uv.Points[0], uv.Points[1], uv.Points[2]
		area := math.Abs((q.U-p.U)*(r.V-p.V) - (q.V-p.V)*(r.U-p.U))
		if uv.Texture >= 0 && area > 1e-15 {
			covered++
		}
	}
	if covered*10 < len(m.F)*9 {
		return errors.New("AI texture covers less than 90% of the mesh")
	}
	return nil
}
