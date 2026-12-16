package main

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"math"
	"os"
)

// glTF uses Y up, and texture coordinates use top-left origin.
func exportTexturedGLB(m Mesh, path string) error {
	if e := validateAI(m); e != nil {
		return e
	}
	var bin bytes.Buffer
	views := []any{}
	access := []any{}
	images := []any{}
	textures := []any{}
	mats := []any{}
	primitives := []any{}
	add := func(b []byte, target int) int {
		for bin.Len()%4 != 0 {
			bin.WriteByte(0)
		}
		i := len(views)
		v := map[string]any{"buffer": 0, "byteOffset": bin.Len(), "byteLength": len(b)}
		if target != 0 {
			v["target"] = target
		}
		views = append(views, v)
		bin.Write(b)
		return i
	}
	acc := func(b []byte, n int, typ string, lo, hi []float64) int {
		i := len(access)
		a := map[string]any{"bufferView": add(b, 34962), "componentType": 5126, "count": n, "type": typ}
		if lo != nil {
			a["min"] = lo
			a["max"] = hi
		}
		access = append(access, a)
		return i
	}
	for i, b := range m.Textures {
		images = append(images, map[string]any{"bufferView": add(b, 0), "mimeType": "image/png"})
		textures = append(textures, map[string]any{"source": i})
		mats = append(mats, map[string]any{"pbrMetallicRoughness": map[string]any{"baseColorTexture": map[string]int{"index": i}, "metallicFactor": 0, "roughnessFactor": .85}})
	}
	mats = append(mats, map[string]any{"pbrMetallicRoughness": map[string]any{"metallicFactor": 0, "roughnessFactor": .85}})
	ns := smoothNormals(m)
	groups := make([][]int, len(m.Textures)+1)
	for i, uv := range m.UV {
		j := uv.Texture
		if j < 0 {
			j = len(m.Textures)
		}
		groups[j] = append(groups[j], i)
	}
	for j, ids := range groups {
		if len(ids) == 0 {
			continue
		}
		var pos, norm, uvs, cols bytes.Buffer
		lo := []float64{math.Inf(1), math.Inf(1), math.Inf(1)}
		hi := []float64{math.Inf(-1), math.Inf(-1), math.Inf(-1)}
		put := func(b *bytes.Buffer, v ...float64) {
			for _, x := range v {
				binary.Write(b, binary.LittleEndian, float32(x))
			}
		}
		for _, fi := range ids {
			f := m.F[fi]
			for k, vi := range []int{f.A, f.B, f.C} {
				v := m.V[vi]
				n := ns[vi]
				xyz := []float64{v.X, v.Z, -v.Y}
				put(&pos, xyz...)
				for a, x := range xyz {
					lo[a] = math.Min(lo[a], x)
					hi[a] = math.Max(hi[a], x)
				}
				put(&norm, n.X, n.Z, -n.Y)
				if j < len(m.Textures) {
					uv := m.UV[fi].Points[k]
					put(&uvs, uv.U, 1-uv.V)
				} else {
					put(&cols, float64(f.Color.R)/255, float64(f.Color.G)/255, float64(f.Color.B)/255)
				}
			}
		}
		n := len(ids) * 3
		attrs := map[string]int{"POSITION": acc(pos.Bytes(), n, "VEC3", lo, hi), "NORMAL": acc(norm.Bytes(), n, "VEC3", nil, nil)}
		if j < len(m.Textures) {
			attrs["TEXCOORD_0"] = acc(uvs.Bytes(), n, "VEC2", nil, nil)
		} else {
			attrs["COLOR_0"] = acc(cols.Bytes(), n, "VEC3", nil, nil)
		}
		primitives = append(primitives, map[string]any{"attributes": attrs, "mode": 4, "material": j})
	}
	for bin.Len()%4 != 0 {
		bin.WriteByte(0)
	}
	doc := map[string]any{"asset": map[string]string{"version": "2.0", "generator": "PhotoForge3D 0.4"}, "scene": 0, "scenes": []any{map[string]any{"nodes": []int{0}}}, "nodes": []any{map[string]int{"mesh": 0}}, "meshes": []any{map[string]any{"primitives": primitives}}, "buffers": []any{map[string]int{"byteLength": bin.Len()}}, "bufferViews": views, "accessors": access, "images": images, "textures": textures, "materials": mats}
	b, e := json.Marshal(doc)
	if e != nil {
		return e
	}
	for len(b)%4 != 0 {
		b = append(b, ' ')
	}
	var out bytes.Buffer
	size := 28 + len(b) + bin.Len()
	if uint64(size) > math.MaxUint32 {
		return fmt.Errorf("GLB too large")
	}
	for _, x := range []uint32{0x46546c67, 2, uint32(size), uint32(len(b)), 0x4e4f534a} {
		binary.Write(&out, binary.LittleEndian, x)
	}
	out.Write(b)
	binary.Write(&out, binary.LittleEndian, uint32(bin.Len()))
	binary.Write(&out, binary.LittleEndian, uint32(0x004e4942))
	out.Write(bin.Bytes())
	return os.WriteFile(path, out.Bytes(), 0644)
}
