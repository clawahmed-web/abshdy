package main

import (
	"bytes"
	"image"
	"image/color"
	"image/png"
	"testing"
)

func TestNeuralMaterialRejectGray(t *testing.T) {
	if RequireNeuralTexture(testAIShape()) == nil {
		t.Fatal("missing UV accepted")
	}
}
func TestNeuralMaterialCoverage(t *testing.T) {
	m := testAIShape()
	var b bytes.Buffer
	im := image.NewRGBA(image.Rect(0, 0, 32, 32))
	for y := 0; y < 32; y++ {
		for x := 0; x < 32; x++ {
			im.Set(x, y, color.RGBA{220, 40, uint8(x * 4), 255})
		}
	}
	png.Encode(&b, im)
	m.Textures = [][]byte{b.Bytes()}
	m.UV = make([]FaceUV, len(m.F))
	for i := range m.UV {
		m.UV[i] = FaceUV{Texture: 0, Points: [3]UVPoint{{0, 0}, {1, 0}, {0, 1}}}
	}
	if e := RequireNeuralTexture(m); e != nil {
		t.Fatal(e)
	}
	m.UV[0].Texture = -1
	if RequireNeuralTexture(m) == nil {
		t.Fatal("partial texture accepted")
	}
	m.UV[0].Texture = 0
	m.Textures[0] = []byte("invalid")
	if RequireNeuralTexture(m) == nil {
		t.Fatal("broken texture accepted")
	}
}

func TestNeuralMaterialRejectBlankAtlas(t *testing.T) {
	m := testAIShape()
	var b bytes.Buffer
	png.Encode(&b, image.NewRGBA(image.Rect(0, 0, 32, 32)))
	m.Textures = [][]byte{b.Bytes()}
	m.UV = make([]FaceUV, len(m.F))
	for i := range m.UV {
		m.UV[i] = FaceUV{Texture: 0, Points: [3]UVPoint{{0, 0}, {1, 0}, {0, 1}}}
	}
	if RequireNeuralTexture(m) == nil {
		t.Fatal("blank atlas accepted")
	}
}
