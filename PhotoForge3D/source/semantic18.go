package main

import (
	"errors"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
	"path/filepath"
)

const semanticSize18 = 384

var semanticNames18 = []string{"Unknown", "Hair", "Skin", "Clothes", "Shoes", "Accessories"}
var semanticColors18 = []RGB{{0, 0, 0}, {60, 36, 25}, {210, 157, 123}, {50, 100, 180}, {45, 45, 50}, {230, 190, 80}}

type SemanticView18 struct {
	IDs  []int
	Mask *image.Gray
}

// FaceIDs18 uses the same orthographic projection, back-face rule and depth
// interpolation as Render. Unobserved pixels are -1, not a guessed label.
func FaceIDs18(m Mesh, c Camera, w, h int) []int {
	ids := make([]int, w*h)
	z := make([]float64, w*h)
	for i := range ids {
		ids[i] = -1
		z[i] = math.Inf(-1)
	}
	p := make([]Point, len(m.V))
	for i, v := range m.V {
		p[i] = project(v, c, w, h)
	}
	_, _, o := basis(c.Yaw, c.Pitch)
	edge := func(a, b Point, x, y float64) float64 { return (x-a.X)*(b.Y-a.Y) - (y-a.Y)*(b.X-a.X) }
	for i, f := range m.F {
		if faceNormal(m, f).dot(o) <= 0 {
			continue
		}
		a, b, d := p[f.A], p[f.B], p[f.C]
		area := edge(a, b, d.X, d.Y)
		if math.Abs(area) < .001 {
			continue
		}
		for y := max(0, int(math.Floor(math.Min(a.Y, math.Min(b.Y, d.Y))))); y <= min(h-1, int(math.Ceil(math.Max(a.Y, math.Max(b.Y, d.Y))))); y++ {
			for x := max(0, int(math.Floor(math.Min(a.X, math.Min(b.X, d.X))))); x <= min(w-1, int(math.Ceil(math.Max(a.X, math.Max(b.X, d.X))))); x++ {
				wa, wb := edge(b, d, float64(x)+.5, float64(y)+.5)/area, edge(d, a, float64(x)+.5, float64(y)+.5)/area
				wc := 1 - wa - wb
				if wa < 0 || wb < 0 || wc < 0 {
					continue
				}
				depth := wa*a.Z + wb*b.Z + wc*d.Z
				k := y*w + x
				if depth > z[k] {
					z[k] = depth
					ids[k] = i
				}
			}
		}
	}
	return ids
}
func semanticMesh18(m Mesh) (Mesh, error) {
	if len(m.F) > 300000 {
		return m, errors.New("Semantic preview supports up to 300k triangles")
	}
	if e := validateAI(m); e != nil {
		return m, e
	}
	out, _, e := ComposeLayers(m)
	if e != nil {
		return m, e
	}
	out = out.Clone()
	lo, hi := out.V[0], out.V[0]
	for _, v := range out.V {
		lo = vlo(lo, v)
		hi = vhi(hi, v)
	}
	span := hi.sub(lo)
	extent := math.Max(span.X, math.Max(span.Y, span.Z))
	if extent < 1e-9 {
		return m, errors.New("Degenerate mesh")
	}
	center := lo.add(hi).mul(.5)
	for i, v := range out.V {
		out.V[i] = v.sub(center).mul(1.9 / extent)
	}
	return out, nil
}

// Render four aligned inputs and preserve the face-ID buffer for each view.
func PrepareSemantic18(m Mesh, dir string) ([]SemanticView18, error) {
	base, e := semanticMesh18(m)
	if e != nil {
		return nil, e
	}
	out := make([]SemanticView18, 4)
	for i := range out {
		c := Camera{Yaw: float64(i * 90), Pitch: 0, Zoom: 1.2}
		ids := FaceIDs18(base, c, semanticSize18, semanticSize18)
		pix := Render(base, c, semanticSize18, semanticSize18, false, true, false, -1)
		im := image.NewRGBA(image.Rect(0, 0, semanticSize18, semanticSize18))
		for k, id := range ids {
			v := pix[k]
			if id < 0 {
				v = 0xf0f0f0
			}
			im.SetRGBA(k%semanticSize18, k/semanticSize18, color.RGBA{uint8(v >> 16), uint8(v >> 8), uint8(v), 255})
		}
		f, e := os.Create(filepath.Join(dir, fmt.Sprintf("view%d.png", i)))
		if e != nil {
			return nil, e
		}
		e = png.Encode(f, im)
		ce := f.Close()
		if e != nil {
			return nil, e
		}
		if ce != nil {
			return nil, ce
		}
		out[i].IDs = ids
	}
	return out, nil
}
func ReadSemanticMasks18(dir string, views []SemanticView18) error {
	if len(views) != 4 {
		return errors.New("Expected four semantic views")
	}
	for i := range views {
		p := filepath.Join(dir, fmt.Sprintf("mask%d.png", i))
		st, e := os.Stat(p)
		if e != nil {
			return e
		}
		if st.Size() > 2<<20 {
			return errors.New("Oversized segmentation mask")
		}
		f, e := os.Open(p)
		if e != nil {
			return e
		}
		cfg, e := png.DecodeConfig(f)
		if e != nil || cfg.Width != semanticSize18 || cfg.Height != semanticSize18 {
			f.Close()
			return errors.New("Invalid segmentation mask dimensions")
		}
		if _, e = f.Seek(0, 0); e != nil {
			f.Close()
			return e
		}
		im, e := png.Decode(f)
		f.Close()
		if e != nil {
			return e
		}
		gray, ok := im.(*image.Gray)
		if !ok || gray.Bounds() != image.Rect(0, 0, semanticSize18, semanticSize18) {
			return errors.New("Invalid segmentation mask dimensions or type")
		}
		views[i].Mask = gray
	}
	return nil
}

// Only a confident majority of visible pixels assigns a face. Hidden and
// ambiguous faces retain original materials. New masks default to hidden.
func SemanticRegions18(m Mesh, views []SemanticView18) ([]Region17, int, error) {
	if e := validateAI(m); e != nil {
		return nil, 0, e
	}
	if len(m.F) > 300000 || len(views) != 4 {
		return nil, 0, errors.New("Invalid semantic mesh/views")
	}
	votes := make([][6]uint32, len(m.F))
	for _, v := range views {
		if v.Mask == nil || len(v.IDs) != semanticSize18*semanticSize18 || v.Mask.Bounds() != image.Rect(0, 0, semanticSize18, semanticSize18) {
			return nil, 0, errors.New("Invalid semantic mask")
		}
		for k, id := range v.IDs {
			label := int(v.Mask.GrayAt(k%semanticSize18, k/semanticSize18).Y)
			if label >= len(semanticNames18) || id < -1 || id >= len(m.F) {
				return nil, 0, errors.New("Invalid label or face index")
			}
			if id >= 0 {
				votes[id][label]++
			}
		}
	}
	out := make([]Region17, 5)
	for i := range out {
		out[i] = Region17{Name: "AI " + semanticNames18[i+1], Color: semanticColors18[i+1], Mask: make([]bool, len(m.F))}
	}
	used := [5]bool{}
	covered := 0
	for i, v := range votes {
		total := uint32(0)
		best := 0
		for j, n := range v {
			total += n
			if j > 0 && n > v[best] {
				best = j
			}
		}
		if best > 0 && total >= 3 && float64(v[best])/float64(total) >= .65 {
			out[best-1].Mask[i] = true
			used[best-1] = true
			covered++
		}
	}
	keep := out[:0]
	for i, r := range out {
		if used[i] {
			keep = append(keep, r)
		}
	}
	return keep, covered, nil
}
