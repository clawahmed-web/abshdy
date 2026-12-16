package main

import (
	"errors"
	"fmt"
	"image"
	"sort"
)

// AutoColorRegions18 groups existing surface colors, not semantic body parts.
// Hidden masks preserve the original textured mesh until enabled explicitly.
func AutoColorRegions18(m Mesh, limit int) ([]Region17, error) {
	if limit < 1 || limit > 8 || len(m.F) > 600000 {
		return nil, errors.New("Color grouping requires 1–8 layers and at most 600k faces")
	}
	if err := validateAI(m); err != nil {
		return nil, err
	}
	base, _, err := ComposeLayers(m)
	if err != nil {
		return nil, err
	}
	tex := make([]image.Image, len(base.Textures))
	for i, b := range base.Textures {
		tex[i] = cachedTexture(b)
	}
	type bin struct{ id, n, r, g, b int }
	bins := make(map[int]bin)
	colors := make([]RGB, len(base.F))
	for i, f := range base.F {
		c := f.Color
		if len(base.UV) == len(base.F) {
			q := base.UV[i]
			if q.Texture >= 0 {
				if q.Texture >= len(tex) || tex[q.Texture] == nil {
					return nil, errors.New("Cannot decode a surface texture")
				}
				r, g, b := 0, 0, 0
				// Centroid plus three interior samples avoid sampling across UV seams.
				for _, w := range [][3]float64{{1. / 3, 1. / 3, 1. / 3}, {.7, .15, .15}, {.15, .7, .15}, {.15, .15, .7}} {
					u, v := 0., 0.
					for k, p := range q.Points {
						u += w[k] * p.U
						v += w[k] * p.V
					}
					s := sampleTexture(tex[q.Texture], u, v)
					r += int(s.R)
					g += int(s.G)
					b += int(s.B)
				}
				c = RGB{uint8(r / 4), uint8(g / 4), uint8(b / 4)}
			}
		}
		colors[i] = c
		id := int(c.R>>4)<<8 | int(c.G>>4)<<4 | int(c.B>>4)
		z := bins[id]
		z.id = id
		z.n++
		z.r += int(c.R)
		z.g += int(c.G)
		z.b += int(c.B)
		bins[id] = z
	}
	ranked := make([]bin, 0, len(bins))
	for _, z := range bins {
		ranked = append(ranked, z)
	}
	sort.Slice(ranked, func(i, j int) bool {
		if ranked[i].n == ranked[j].n {
			return ranked[i].id < ranked[j].id
		}
		return ranked[i].n > ranked[j].n
	})
	distance := func(a, b RGB) int {
		r, g, v := int(a.R)-int(b.R), int(a.G)-int(b.G), int(a.B)-int(b.B)
		return r*r + g*g + v*v
	}
	palette := []RGB{}
	for _, z := range ranked {
		c := RGB{uint8(z.r / z.n), uint8(z.g / z.n), uint8(z.b / z.n)}
		close := false
		for _, p := range palette {
			if distance(c, p) < 32*32 {
				close = true
				break
			}
		}
		if !close {
			palette = append(palette, c)
			if len(palette) == limit {
				break
			}
		}
	}
	regions := make([]Region17, len(palette))
	for i, c := range palette {
		regions[i] = Region17{Name: fmt.Sprintf("Auto color %d", i+1), Color: c, Mask: make([]bool, len(base.F))}
	}
	for i, c := range colors {
		best := 0
		for j := 1; j < len(palette); j++ {
			if distance(c, palette[j]) < distance(c, palette[best]) {
				best = j
			}
		}
		regions[best].Mask[i] = true
	}
	return regions, nil
}
