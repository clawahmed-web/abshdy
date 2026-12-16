package main

import (
	"errors"
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
)

// CPU studio lighting: diffuse/specular approximation, not a path tracer.
func studioShade(v, n, view Vec, l StudioLight, m StudioMaterial) (float64, float64) {
	d := l.Position
	atten := 1.
	if l.Kind != "directional" {
		d = d.sub(v)
		atten = 1 / (1 + .10*d.dot(d))
	}
	d = d.norm()
	diff := math.Max(0, n.dot(d))
	half := d.add(view).norm()
	power := 4 + 124*(1-m.Roughness)*(1-m.Roughness)
	if l.Kind == "area" {
		power /= 1 + l.Size
	}
	spec := math.Pow(math.Max(0, n.dot(half)), power) * (.08 + .65*m.Specular + .25*m.Metallic) * l.Intensity * atten
	if diff <= 0 {
		spec = 0
	}
	return l.Ambient + diff*l.Intensity*atten*(1-.65*m.Metallic), spec
}

// Project cast shadows onto a floor beneath the visible mesh. The floor shadow
// is an approximation; this is not self-shadowing or physically based rendering.
func studioGroundShadow(pix []uint32, m Mesh, c Camera, w, h int, l StudioLight) {
	if len(m.F) == 0 || len(m.F) > 150000 || l.Position.Z <= .05 {
		return
	}
	floor := math.Inf(1)
	for _, f := range m.F {
		for _, i := range []int{f.A, f.B, f.C} {
			floor = math.Min(floor, m.V[i].Z)
		}
	}
	floor -= .015
	samples := []Vec{l.Position}
	if l.Kind == "area" {
		samples = []Vec{l.Position, l.Position.add(Vec{l.Size * .6, 0, 0}), l.Position.add(Vec{-l.Size * .6, 0, 0})}
	}
	coverage := make([]uint8, w*h)
	for _, lp := range samples {
		mask := make([]bool, w*h)
		p := make([]Point, len(m.V))
		valid := make([]bool, len(m.V))
		for i, v := range m.V {
			d := lp
			if l.Kind != "directional" {
				d = lp.sub(v)
			}
			if d.Z <= .05 {
				continue
			}
			t := (v.Z - floor) / d.Z
			if t > 100 {
				continue
			}
			p[i] = project(v.sub(d.mul(t)), c, w, h)
			valid[i] = true
		}
		edge := func(a, b Point, x, y float64) float64 { return (x-a.X)*(b.Y-a.Y) - (y-a.Y)*(b.X-a.X) }
		for _, f := range m.F {
			if !valid[f.A] || !valid[f.B] || !valid[f.C] {
				continue
			}
			a, b, d := p[f.A], p[f.B], p[f.C]
			area := edge(a, b, d.X, d.Y)
			if math.Abs(area) < .01 {
				continue
			}
			x0, x1 := max(0, int(math.Floor(math.Min(a.X, math.Min(b.X, d.X))))), min(w-1, int(math.Ceil(math.Max(a.X, math.Max(b.X, d.X)))))
			y0, y1 := max(0, int(math.Floor(math.Min(a.Y, math.Min(b.Y, d.Y))))), min(h-1, int(math.Ceil(math.Max(a.Y, math.Max(b.Y, d.Y)))))
			for y := y0; y <= y1; y++ {
				for x := x0; x <= x1; x++ {
					u, v := edge(b, d, float64(x)+.5, float64(y)+.5)/area, edge(d, a, float64(x)+.5, float64(y)+.5)/area
					if u >= 0 && v >= 0 && u+v <= 1 {
						mask[y*w+x] = true
					}
				}
			}
		}
		for i, on := range mask {
			if on {
				coverage[i]++
			}
		}
	}
	for i, k := range coverage {
		if k == 0 {
			continue
		}
		f := 1 - .5*float64(k)/float64(len(samples))
		v := pix[i]
		pix[i] = uint32(float64(v>>16&255)*f)<<16 | uint32(float64(v>>8&255)*f)<<8 | uint32(float64(v&255)*f)
	}
}
func StudioPNG(m Mesh, s StudioScene, c Camera, w, h int, path string) error {
	if w < 64 || h < 64 || w > 1920 || h > 1920 {
		return errors.New("Render dimensions must be 64–1920")
	}
	out, mat, e := StudioRenderMesh(m, s)
	if e != nil {
		return e
	}
	if s.CameraSet {
		c = s.Camera
	}
	p := renderStudio(out, c, w, h, false, true, false, -1, &s.Light, mat, s.Shadows, s.ExtraLights...)
	im := image.NewRGBA(image.Rect(0, 0, w, h))
	for i, v := range p {
		im.SetRGBA(i%w, i/w, color.RGBA{uint8(v >> 16), uint8(v >> 8), uint8(v), 255})
	}
	f, e := os.Create(path)
	if e != nil {
		return e
	}
	defer f.Close()
	return png.Encode(f, im)
}
