package main

import (
	"bytes"
	"crypto/sha256"
	"image"
	"sync"
)

var textureCache16 = struct {
	sync.Mutex
	entries map[[32]byte]image.Image
	order   [][32]byte
	pixels  int
}{entries: map[[32]byte]image.Image{}}

// Content-addressed, bounded cache avoids decoding the same PNG on each orbit.
func cachedTexture(b []byte) image.Image {
	key := sha256.Sum256(b)
	textureCache16.Lock()
	defer textureCache16.Unlock()
	if im, ok := textureCache16.entries[key]; ok {
		return im
	}
	cfg, _, e := image.DecodeConfig(bytes.NewReader(b))
	if e != nil || cfg.Width < 1 || cfg.Height < 1 || cfg.Width > 4096 || cfg.Height > 4096 {
		return nil
	}
	im, _, e := image.Decode(bytes.NewReader(b))
	if e != nil {
		return nil
	}
	n := cfg.Width * cfg.Height
	for len(textureCache16.order) > 0 && (textureCache16.pixels+n > 16*1024*1024 || len(textureCache16.order) >= 8) {
		k := textureCache16.order[0]
		textureCache16.order = textureCache16.order[1:]
		old := textureCache16.entries[k]
		textureCache16.pixels -= old.Bounds().Dx() * old.Bounds().Dy()
		delete(textureCache16.entries, k)
	}
	textureCache16.entries[key] = im
	textureCache16.order = append(textureCache16.order, key)
	textureCache16.pixels += n
	return im
}
