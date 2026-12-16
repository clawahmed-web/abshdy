package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
)

// Export skeletal GLB preserving composed UVs; sampled quaternion channels
// reproduce the studio's Euler poses at sample frames. Hidden shells are omitted.
func ExportRigGLB17(m Mesh, s StudioScene, path string) error {
	if e := s.Check(m); e != nil {
		return e
	}
	if e := s.Rig.Check(m); e != nil {
		return e
	}
	if len(s.Rig.Keys) == 0 {
		return errors.New("Add animation keys first")
	}
	s.Frame = 0
	rest := s
	rest.Rig = StudioRig{}
	base, _, e := StudioRenderMesh(m, rest)
	if e != nil {
		return e
	}
	if len(base.F) == 0 {
		return errors.New("No visible geometry")
	}
	if len(base.UV) == 0 {
		base.UV = make([]FaceUV, len(base.F))
		for i := range base.UV {
			base.UV[i] = bareUV()
		}
	}
	dir, e := os.MkdirTemp("", "pf17-glb-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(dir)
	p := filepath.Join(dir, "base.glb")
	if e = exportTexturedGLB(base, p); e != nil {
		return e
	}
	raw, e := os.ReadFile(p)
	if e != nil {
		return e
	}
	n := int(binary.LittleEndian.Uint32(raw[12:16]))
	var doc map[string]any
	if e = json.Unmarshal(raw[20:20+n], &doc); e != nil {
		return e
	}
	bin := bytes.NewBuffer(append([]byte(nil), raw[28+n:]...))
	views := doc["bufferViews"].([]any)
	acc := doc["accessors"].([]any)
	add := func(b []byte, count, ct int, typ string, target int, bounds []float64) int {
		for bin.Len()%4 != 0 {
			bin.WriteByte(0)
		}
		v := map[string]any{"buffer": 0, "byteOffset": bin.Len(), "byteLength": len(b)}
		if target != 0 {
			v["target"] = target
		}
		views = append(views, v)
		bin.Write(b)
		a := map[string]any{"bufferView": len(views) - 1, "componentType": ct, "count": count, "type": typ}
		if len(bounds) == 2 {
			a["min"] = []float64{bounds[0]}
			a["max"] = []float64{bounds[1]}
		}
		acc = append(acc, a)
		return len(acc) - 1
	}
	put := func(b *bytes.Buffer, vals ...float64) {
		for _, v := range vals {
			binary.Write(b, binary.LittleEndian, float32(v))
		}
	}
	nodes := []any{map[string]any{"mesh": 0, "skin": 0}}
	roots := []int{0}
	joints := []int{}
	var inv bytes.Buffer
	for i, b := range s.Rig.Bones {
		joints = append(joints, i+1)
		head := b.Head
		if b.Parent >= 0 {
			head = head.sub(s.Rig.Bones[b.Parent].Head)
		} else {
			roots = append(roots, i+1)
		}
		node := map[string]any{"name": b.Name, "translation": []float64{head.X, head.Z, -head.Y}}
		children := []int{}
		for j, c := range s.Rig.Bones {
			if c.Parent == i {
				children = append(children, j+1)
			}
		}
		if len(children) > 0 {
			node["children"] = children
		}
		nodes = append(nodes, node)
		put(&inv, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.Head.X, -b.Head.Z, b.Head.Y, 1)
	}
	doc["nodes"] = nodes
	doc["scenes"] = []any{map[string]any{"nodes": roots}}
	doc["skins"] = []any{map[string]any{"joints": joints, "inverseBindMatrices": add(inv.Bytes(), len(joints), 5126, "MAT4", 0, nil)}}
	groups := make([][]int, len(base.Textures)+1)
	for i, q := range base.UV {
		j := q.Texture
		if j < 0 {
			j = len(base.Textures)
		}
		groups[j] = append(groups[j], i)
	}
	prims := doc["meshes"].([]any)[0].(map[string]any)["primitives"].([]any)
	pi := 0
	for _, ids := range groups {
		if len(ids) == 0 {
			continue
		}
		var jbuf, wbuf bytes.Buffer
		for _, id := range ids {
			f := base.F[id]
			for _, vi := range []int{f.A, f.B, f.C} {
				w := s.Rig.Weights[vi]
				for _, j := range []int{w.A, w.B, 0, 0} {
					binary.Write(&jbuf, binary.LittleEndian, uint16(j))
				}
				put(&wbuf, w.Weight, 1-w.Weight, 0, 0)
			}
		}
		attrs := prims[pi].(map[string]any)["attributes"].(map[string]any)
		attrs["JOINTS_0"] = add(jbuf.Bytes(), len(ids)*3, 5123, "VEC4", 34962, nil)
		attrs["WEIGHTS_0"] = add(wbuf.Bytes(), len(ids)*3, 5126, "VEC4", 34962, nil)
		pi++
	}
	// Embed maps only for matching texture identities, preserving existing albedo.
	images := doc["images"].([]any)
	textures := doc["textures"].([]any)
	materials := doc["materials"].([]any)
	addMap := func(b []byte) int {
		for bin.Len()%4 != 0 {
			bin.WriteByte(0)
		}
		views = append(views, map[string]any{"buffer": 0, "byteOffset": bin.Len(), "byteLength": len(b)})
		bin.Write(b)
		images = append(images, map[string]any{"bufferView": len(views) - 1, "mimeType": "image/png"})
		textures = append(textures, map[string]any{"source": len(images) - 1})
		return len(textures) - 1
	}
	for i, b := range base.Textures {
		h := sha256.Sum256(b)
		for _, mp := range s.PBRMaps {
			if mp.Base != h {
				continue
			}
			mat := materials[i].(map[string]any)
			if len(mp.Normal) > 0 {
				mat["normalTexture"] = map[string]int{"index": addMap(mp.Normal)}
			}
			if len(mp.MetallicRoughness) > 0 {
				pbr := mat["pbrMetallicRoughness"].(map[string]any)
				pbr["metallicRoughnessTexture"] = map[string]int{"index": addMap(mp.MetallicRoughness)}
				pbr["metallicFactor"] = 1
				pbr["roughnessFactor"] = 1
			}
		}
	}
	doc["images"] = images
	doc["textures"] = textures
	step := max(1, (s.End+239)/240)
	frames := []int{}
	for f := 0; f < s.End; f += step {
		frames = append(frames, f)
	}
	frames = append(frames, s.End)
	var times bytes.Buffer
	for _, f := range frames {
		put(&times, float64(f)/float64(s.FPS))
	}
	ta := add(times.Bytes(), len(frames), 5126, "SCALAR", 0, []float64{0, float64(s.End) / float64(s.FPS)})
	samplers, channels := []any{}, []any{}
	for i := range joints {
		var qbuf bytes.Buffer
		prev := [4]float64{0, 0, 0, 1}
		for _, f := range frames {
			q := studioQuat17(s.Rig.Rotation(i, f))
			dot := 0.
			for k := range q {
				dot += q[k] * prev[k]
			}
			if dot < 0 {
				for k := range q {
					q[k] = -q[k]
				}
			}
			put(&qbuf, q[:]...)
			prev = q
		}
		samplers = append(samplers, map[string]any{"input": ta, "output": add(qbuf.Bytes(), len(frames), 5126, "VEC4", 0, nil), "interpolation": "LINEAR"})
		channels = append(channels, map[string]any{"sampler": i, "target": map[string]any{"node": i + 1, "path": "rotation"}})
	}
	doc["animations"] = []any{map[string]any{"name": "Studio animation", "samplers": samplers, "channels": channels}}
	doc["bufferViews"] = views
	doc["accessors"] = acc
	for bin.Len()%4 != 0 {
		bin.WriteByte(0)
	}
	doc["buffers"] = []any{map[string]int{"byteLength": bin.Len()}}
	j, e := json.Marshal(doc)
	if e != nil {
		return e
	}
	for len(j)%4 != 0 {
		j = append(j, ' ')
	}
	var out bytes.Buffer
	for _, x := range []uint32{0x46546c67, 2, uint32(28 + len(j) + bin.Len()), uint32(len(j)), 0x4e4f534a} {
		binary.Write(&out, binary.LittleEndian, x)
	}
	out.Write(j)
	binary.Write(&out, binary.LittleEndian, uint32(bin.Len()))
	binary.Write(&out, binary.LittleEndian, uint32(0x004e4942))
	out.Write(bin.Bytes())
	return AtomicProject17(path, out.Bytes())
}
func studioQuat17(r Vec) [4]float64 {
	sx, cx := math.Sincos(r.X * math.Pi / 360)
	sy, cy := math.Sincos(r.Y * math.Pi / 360)
	sz, cz := math.Sincos(r.Z * math.Pi / 360)
	x := sx*cy*cz - cx*sy*sz
	y := cx*sy*cz + sx*cy*sz
	z := cx*cy*sz - sx*sy*cz
	w := cx*cy*cz + sx*sy*sz
	return [4]float64{x, z, -y, w}
}

// FFmpeg is optional and deliberately external. Never overwrites an existing MP4.
func ExportMP417(m Mesh, s StudioScene, c Camera, ffmpeg, path string) error {
	if _, e := os.Stat(path); e == nil {
		return errors.New("MP4 already exists")
	}
	if ffmpeg == "" {
		return errors.New("FFmpeg executable required")
	}
	dir, e := os.MkdirTemp("", "pf17-video-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(dir)
	if s.End > 239 {
		return errors.New("MP4 export currently supports at most 240 frames")
	}
	for f := 0; f <= s.End; f++ {
		s.Frame = f
		if e = StudioPNG(m, s, c, 640, 480, filepath.Join(dir, fmt.Sprintf("frame_%05d.png", f))); e != nil {
			return e
		}
	}
	cmd := exec.Command(ffmpeg, "-nostdin", "-v", "error", "-n", "-framerate", strconv.Itoa(s.FPS), "-i", filepath.Join(dir, "frame_%05d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", path)
	b, e := cmd.CombinedOutput()
	if e != nil {
		return fmt.Errorf("FFmpeg: %v %s", e, b)
	}
	return nil
}
