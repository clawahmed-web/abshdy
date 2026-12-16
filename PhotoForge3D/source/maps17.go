package main

import (
	"bytes"
	"crypto/sha256"
	"errors"
	"image"
	"image/png"
	"math"
	"os"
)

// Map bindings use the base texture's digest, so changed or reordered UV textures
// cannot accidentally inherit a different object's material maps.
type PBRMap17 struct {
	Base                      [32]byte
	Normal, MetallicRoughness []byte
}

func CheckMaps17(s StudioScene) error {
	if len(s.PBRMaps) > 8 {
		return errors.New("Maximum 8 texture map bindings")
	}
	seen := map[[32]byte]bool{}
	for _, m := range s.PBRMaps {
		if seen[m.Base] {
			return errors.New("Duplicate map binding")
		}
		seen[m.Base] = true
		for _, b := range [][]byte{m.Normal, m.MetallicRoughness} {
			if len(b) == 0 {
				continue
			}
			if len(b) > 32<<20 {
				return errors.New("Map too large")
			}
			cfg, e := png.DecodeConfig(bytes.NewReader(b))
			if e != nil || cfg.Width < 1 || cfg.Height < 1 || cfg.Width > 4096 || cfg.Height > 4096 {
				return errors.New("Invalid map PNG")
			}
		}
	}
	return nil
}
func ReadMap17(path string) ([]byte, error) {
	f, e := os.Open(path)
	if e != nil {
		return nil, e
	}
	defer f.Close()
	cfg, _, e := image.DecodeConfig(f)
	if e != nil || cfg.Width < 1 || cfg.Height < 1 || cfg.Width > 4096 || cfg.Height > 4096 {
		return nil, errors.New("Map must be image <=4096 pixels per side")
	}
	if _, e = f.Seek(0, 0); e != nil {
		return nil, e
	}
	im, _, e := image.Decode(f)
	if e != nil {
		return nil, e
	}
	var b bytes.Buffer
	if e = png.Encode(&b, im); e != nil {
		return nil, e
	}
	return b.Bytes(), nil
}
func PutMap17(s StudioScene, base []byte, normal bool, b []byte) (StudioScene, error) {
	if len(base) == 0 || len(b) == 0 {
		return s, errors.New("Choose base texture and map")
	}
	out := s
	out.PBRMaps = append([]PBRMap17(nil), s.PBRMaps...)
	id := sha256.Sum256(base)
	i := 0
	for ; i < len(out.PBRMaps); i++ {
		if out.PBRMaps[i].Base == id {
			break
		}
	}
	if i == len(out.PBRMaps) {
		out.PBRMaps = append(out.PBRMaps, PBRMap17{Base: id})
	}
	if normal {
		out.PBRMaps[i].Normal = append([]byte(nil), b...)
	} else {
		out.PBRMaps[i].MetallicRoughness = append([]byte(nil), b...)
	}
	if e := CheckMaps17(out); e != nil {
		return s, e
	}
	return out, nil
}

// Directional shadow map sampled at vertices. Approximate, bounded CPU preview.
func VertexShadow17(m Mesh, l StudioLight) []float64 {
	if l.Kind != "directional" || len(m.F) == 0 || len(m.F) > 150000 || len(m.V) == 0 {
		return nil
	}
	d := l.Position.norm()
	if d.dot(d) < .5 {
		return nil
	}
	a := Vec{0, 0, 1}
	if math.Abs(d.dot(a)) > .95 {
		a = Vec{0, 1, 0}
	}
	r := a.cross(d).norm()
	u := d.cross(r)
	loX, loY, hiX, hiY := math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)
	for _, v := range m.V {
		x, y := v.dot(r), v.dot(u)
		loX = math.Min(loX, x)
		loY = math.Min(loY, y)
		hiX = math.Max(hiX, x)
		hiY = math.Max(hiY, y)
	}
	span := math.Max(hiX-loX, hiY-loY)
	if span < 1e-7 {
		return nil
	}
	const size = 256
	scale := float64(size-5) / span
	p := make([]Point, len(m.V))
	for i, v := range m.V {
		p[i] = Point{2 + (v.dot(r)-loX)*scale, 2 + (v.dot(u)-loY)*scale, v.dot(d)}
	}
	depth := make([]float64, size*size)
	for i := range depth {
		depth[i] = math.Inf(-1)
	}
	edge := func(a, b Point, x, y float64) float64 { return (x-a.X)*(b.Y-a.Y) - (y-a.Y)*(b.X-a.X) }
	for _, f := range m.F {
		a, b, c := p[f.A], p[f.B], p[f.C]
		area := edge(a, b, c.X, c.Y)
		if math.Abs(area) < 1e-8 {
			continue
		}
		for y := max(0, int(math.Floor(math.Min(a.Y, math.Min(b.Y, c.Y))))); y <= min(size-1, int(math.Ceil(math.Max(a.Y, math.Max(b.Y, c.Y))))); y++ {
			for x := max(0, int(math.Floor(math.Min(a.X, math.Min(b.X, c.X))))); x <= min(size-1, int(math.Ceil(math.Max(a.X, math.Max(b.X, c.X))))); x++ {
				wa, wb := edge(b, c, float64(x), float64(y))/area, edge(c, a, float64(x), float64(y))/area
				wc := 1 - wa - wb
				if wa >= -1e-8 && wb >= -1e-8 && wc >= -1e-8 {
					z := wa*a.Z + wb*b.Z + wc*c.Z
					if z > depth[y*size+x] {
						depth[y*size+x] = z
					}
				}
			}
		}
	}
	out := make([]float64, len(p))
	bias := span * .018
	for i, v := range p {
		n, blocked := 0, 0
		x, y := int(math.Round(v.X)), int(math.Round(v.Y))
		for dy := -1; dy <= 1; dy++ {
			for dx := -1; dx <= 1; dx++ {
				xx, yy := x+dx, y+dy
				if xx < 0 || yy < 0 || xx >= size || yy >= size {
					continue
				}
				n++
				if depth[yy*size+xx] > v.Z+bias {
					blocked++
				}
			}
		}
		out[i] = 1 - .75*float64(blocked)/float64(max(1, n))
	}
	return out
}
