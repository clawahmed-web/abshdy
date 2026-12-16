package main

import (
	"errors"
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
)

// FourViews renders the same geometry and material from four orthographic
// cameras, with common framing. Order: front, right, back, left.
func FourViews(m Mesh, size int, colored bool) ([4]*image.RGBA, error) {
	var views [4]*image.RGBA
	if e := validateAI(m); e != nil {
		return views, e
	}
	if size < 128 || size > 1600 {
		return views, errors.New("Invalid image size")
	}
	if colored {
		var e error
		m, _, e = ComposeLayers(m)
		if e != nil {
			return views, e
		}
	}
	lo, hi := m.V[0], m.V[0]
	for _, v := range m.V {
		lo = vlo(lo, v)
		hi = vhi(hi, v)
	}
	center := lo.add(hi).mul(.5)
	span := hi.sub(lo)
	extent := math.Max(span.X, math.Max(span.Y, span.Z))
	if extent < 1e-9 {
		return views, errors.New("Degenerate mesh")
	}
	// Recenter a rendering copy, never alter the editable model.
	m = m.Clone()
	for i, v := range m.V {
		m.V[i] = v.sub(center).mul(1.9 / extent)
	}
	for j := 0; j < 4; j++ {
		p := Render(m, Camera{Yaw: float64(j * 90), Pitch: 0, Zoom: 1.2}, size, size, false, colored, false, -1)
		im := image.NewRGBA(image.Rect(0, 0, size, size))
		for i, c := range p {
			im.SetRGBA(i%size, i/size, color.RGBA{uint8(c >> 16), uint8(c >> 8), uint8(c), 255})
		}
		views[j] = im
	}
	return views, nil
}
func SaveFourViews(m Mesh, path string, colored bool) error {
	const size = 640
	views, e := FourViews(m, size, colored)
	if e != nil {
		return e
	}
	im := image.NewRGBA(image.Rect(0, 0, size*2, size*2))
	for k, v := range views {
		for y := 0; y < size; y++ {
			for x := 0; x < size; x++ {
				im.SetRGBA(x+(k%2)*size, y+(k/2)*size, v.RGBAAt(x, y))
			}
		}
	}
	f, e := os.Create(path)
	if e != nil {
		return e
	}
	defer f.Close()
	return png.Encode(f, im)
}

// DragTransform moves an object or one selected vertex in the camera plane;
// rotation and scale apply to the whole model. Geometry-associated UVs remain intact.
func DragTransform(m *Mesh, c Camera, w, h int, mode string, vertex int, dx, dy float64) bool {
	if len(m.V) == 0 || w <= 0 || h <= 0 || c.Zoom <= 0 || math.IsNaN(dx) || math.IsNaN(dy) || math.IsInf(dx, 0) || math.IsInf(dy, 0) {
		return false
	}
	switch mode {
	case "move":
		if vertex >= len(m.V) {
			return false
		}
		r, u, _ := basis(c.Yaw, c.Pitch)
		s := float64(min(w, h)) * .36 * c.Zoom
		d := r.mul(dx / s).sub(u.mul(dy / s))
		if vertex >= 0 {
			m.V[vertex] = m.V[vertex].add(d)
		} else {
			m.Transform(d, 1, 0)
		}
	case "rotate":
		if vertex >= 0 {
			return false
		}
		m.Transform(Vec{}, 1, dx*.45)
	case "scale":
		if vertex >= 0 {
			return false
		}
		m.Transform(Vec{}, math.Exp(math.Max(-.2, math.Min(.2, dx*.008))), 0)
	default:
		return false
	}
	return true
}
