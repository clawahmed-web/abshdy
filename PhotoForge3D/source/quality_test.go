package main

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
	"path/filepath"
	"testing"
)

func TestQualityNormals(t *testing.T) {
	m := testAIShape()
	n := smoothNormals(m)
	for _, v := range n {
		if math.Abs(v.dot(v)-1) > 1e-6 {
			t.Fatal("not normalized")
		}
	}
}
func TestTextureRoundtripExport(t *testing.T) {
	m := testAIShape()
	im := image.NewRGBA(image.Rect(0, 0, 2, 2))
	for y := 0; y < 2; y++ {
		for x := 0; x < 2; x++ {
			im.SetRGBA(x, y, color.RGBA{240, 25, 10, 255})
		}
	}
	var b bytes.Buffer
	png.Encode(&b, im)
	m.Textures = [][]byte{b.Bytes()}
	m.UV = make([]FaceUV, len(m.F))
	for i := range m.UV {
		m.UV[i] = FaceUV{0, [3]UVPoint{{0, 0}, {1, 0}, {0, 1}}}
	}
	if e := validateAI(m); e != nil {
		t.Fatal(e)
	}
	if m.Clone().UV[0] != m.UV[0] {
		t.Fatal("undo lost UV")
	}
	p := filepath.Join(t.TempDir(), "mesh.glb")
	if e := Export(m, p); e != nil {
		t.Fatal(e)
	}
	data, _ := os.ReadFile(p)
	n := binary.LittleEndian.Uint32(data[12:])
	var doc map[string]any
	if e := json.Unmarshal(data[20:20+n], &doc); e != nil {
		t.Fatal(e)
	}
	if len(doc["images"].([]any)) != 1 {
		t.Fatal("texture absent")
	}
	if !bytes.Contains(data, []byte("TEXCOORD_0")) {
		t.Fatal("UV absent")
	}
	if !bytes.Contains(data, []byte("NORMAL")) {
		t.Fatal("normals absent")
	}
	if !bytes.Contains(data, b.Bytes()) {
		t.Fatal("PNG absent")
	}
	m.UV[0].Texture = 7
	if validateAI(m) == nil {
		t.Fatal("invalid texture accepted")
	}
}
func TestTextureSample(t *testing.T) {
	im := image.NewRGBA(image.Rect(0, 0, 2, 2))
	im.Set(0, 0, color.RGBA{255, 0, 0, 255})
	if c := sampleTexture(im, .1, .9); c.R != 255 {
		t.Fatal(c)
	}
}
