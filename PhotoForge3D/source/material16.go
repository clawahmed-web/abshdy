package main

import (
	"errors"
	"math"
)

// MaterialLayer is a reversible per-object scalar material override. It blends
// roughness, metallic and specular only; base UV colors remain untouched.
type MaterialLayer struct {
	Name    string
	Object  int
	Enabled bool
	Opacity float64
	Value   StudioMaterial
}

func CheckMaterialLayers(s StudioScene) error {
	if len(s.MaterialLayers) > 64 || len(s.ExtraLights) > 4 {
		return errors.New("Studio layer/light limit")
	}
	for _, l := range s.MaterialLayers {
		if l.Object < 0 || l.Object >= len(s.Objects) || !finite(l.Opacity) || l.Opacity < 0 || l.Opacity > 1 {
			return errors.New("Invalid material layer")
		}
		for _, v := range []float64{l.Value.Roughness, l.Value.Metallic, l.Value.Specular} {
			if !finite(v) || v < 0 || v > 1 {
				return errors.New("Invalid layer material")
			}
		}
	}
	for _, l := range s.ExtraLights {
		if (l.Kind != "directional" && l.Kind != "point" && l.Kind != "area") || !validStudioVec(l.Position) || l.Position.dot(l.Position) < .01 || !finite(l.Intensity) || l.Intensity < 0 || l.Intensity > 4 || !finite(l.Ambient) || l.Ambient < 0 || l.Ambient > 1 || !finite(l.Size) || l.Size < 0 || l.Size > 4 {
			return errors.New("Invalid additional light")
		}
	}
	return nil
}
func LayeredMaterial(s StudioScene, i int) StudioMaterial {
	m := s.Objects[i].Material
	for _, l := range s.MaterialLayers {
		if !l.Enabled || l.Object != i {
			continue
		}
		t := l.Opacity
		m = StudioMaterial{m.Roughness*(1-t) + l.Value.Roughness*t, m.Metallic*(1-t) + l.Value.Metallic*t, m.Specular*(1-t) + l.Value.Specular*t}
	}
	return m
}
func MultiLightShade(v, n, view Vec, key StudioLight, extra []StudioLight, m StudioMaterial) (float64, float64) {
	a, b := studioShade(v, n, view, key, m)
	for _, l := range extra {
		l.Ambient = 0
		c, d := studioShade(v, n, view, l, m)
		a += c
		b += d
	}
	return math.Min(4, a), math.Min(4, b)
}
