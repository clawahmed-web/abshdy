package main

import (
	"image"
	"image/color"
	"math"
)

type Camera struct{ Yaw, Pitch, Zoom, PanX, PanY float64 }
type Point struct{ X, Y, Z float64 }

func project(v Vec, c Camera, w, h int) Point {
	r, u, o := basis(c.Yaw, c.Pitch)
	s := float64(min(w, h)) * .36 * c.Zoom
	return Point{float64(w)/2 + c.PanX + v.dot(r)*s, float64(h)/2 + c.PanY - v.dot(u)*s, v.dot(o)}
}
func Render(m Mesh, c Camera, w, h int, wire, photo, edit bool, selected int) []uint32 {
	return renderStudio(m, c, w, h, wire, photo, edit, selected, nil, nil, false)
}

func renderStudio(m Mesh, c Camera, w, h int, wire, photo, edit bool, selected int, lightSettings *StudioLight, materials []StudioMaterial, shadows bool, extra ...StudioLight) []uint32 {
	pix := make([]uint32, w*h)
	z := make([]float64, w*h)
	for y := 0; y < h; y++ {
		g := uint32(32 + 12*y/max(1, h))
		for x := 0; x < w; x++ {
			i := y*w + x
			pix[i] = g<<16 | (g+2)<<8 | (g + 5)
			z[i] = math.Inf(-1)
		}
	}
	put := func(x, y int, cl uint32) {
		if x >= 0 && x < w && y >= 0 && y < h {
			pix[y*w+x] = cl
		}
	}
	line := func(a, b Point, col uint32) {
		dx, dy := b.X-a.X, b.Y-a.Y
		n := int(math.Max(math.Abs(dx), math.Abs(dy)))
		if n > max(w, h)*8 {
			return
		}
		for i := 0; i <= n; i++ {
			t := float64(i) / float64(max(1, n))
			put(int(a.X+t*dx), int(a.Y+t*dy), col)
		}
	}
	for i := -10; i <= 10; i++ {
		v := float64(i) * .2
		col := uint32(0x39404a)
		if i == 0 {
			col = 0x536853
		}
		line(project(Vec{v, -2, -1}, c, w, h), project(Vec{v, 2, -1}, c, w, h), col)
		if i == 0 {
			col = 0x88524b
		}
		line(project(Vec{-2, v, -1}, c, w, h), project(Vec{2, v, -1}, c, w, h), col)
	}
	if lightSettings != nil && shadows && !wire {
		studioGroundShadow(pix, m, c, w, h, *lightSettings)
		for _, l := range extra {
			if l.Intensity > .01 {
				studioGroundShadow(pix, m, c, w, h, l)
			}
		}
	}
	p := make([]Point, len(m.V))
	pr, pu, po := basis(c.Yaw, c.Pitch)
	ps := float64(min(w, h)) * .36 * c.Zoom
	for i, v := range m.V {
		p[i] = Point{float64(w)/2 + c.PanX + v.dot(pr)*ps, float64(h)/2 + c.PanY - v.dot(pu)*ps, v.dot(po)}
	}
	_, _, o := basis(c.Yaw, c.Pitch)
	r, u, _ := basis(c.Yaw, c.Pitch)
	light := o.mul(.7).add(u.mul(.75)).add(r.mul(-.35)).norm()
	normals := smoothNormals(m)
	shades := make([]float64, len(normals))
	for i, n := range normals {
		shades[i] = .58 + .42*math.Max(0, n.dot(light))
	}
	edge := func(a, b Point, x, y float64) float64 { return (x-a.X)*(b.Y-a.Y) - (y-a.Y)*(b.X-a.X) }
	tex := make([]image.Image, len(m.Textures))
	if photo {
		for i, b := range m.Textures {
			tex[i] = cachedTexture(b)
		}
	}
	var shadow17 []float64
	if lightSettings != nil && shadows && !wire {
		shadow17 = VertexShadow17(m, *lightSettings)
	}
	for fi, f := range m.F {
		var uv FaceUV
		var im image.Image
		if photo && len(m.UV) == len(m.F) {
			uv = m.UV[fi]
			if uv.Texture >= 0 && uv.Texture < len(tex) {
				im = tex[uv.Texture]
			}
		}
		a, b, d := p[f.A], p[f.B], p[f.C]
		normal := m.V[f.B].sub(m.V[f.A]).cross(m.V[f.C].sub(m.V[f.A])).norm()
		if normal.dot(o) <= 0 {
			continue
		}
		if wire {
			line(a, b, 0x9db2c8)
			line(b, d, 0x9db2c8)
			line(d, a, 0x9db2c8)
			continue
		}
		area := edge(a, b, d.X, d.Y)
		if math.Abs(area) < .001 {
			continue
		}
		x0 := max(0, int(math.Floor(math.Min(a.X, math.Min(b.X, d.X)))))
		x1 := min(w-1, int(math.Ceil(math.Max(a.X, math.Max(b.X, d.X)))))
		y0 := max(0, int(math.Floor(math.Min(a.Y, math.Min(b.Y, d.Y)))))
		y1 := min(h-1, int(math.Ceil(math.Max(a.Y, math.Max(b.Y, d.Y)))))
		var ds, ss [3]float64
		if lightSettings != nil {
			mat := studioMaterial()
			if fi < len(materials) {
				mat = materials[fi]
			}
			for k, vi := range []int{f.A, f.B, f.C} {
				ds[k], ss[k] = MultiLightShade(m.V[vi], normals[vi], o, *lightSettings, extra, mat)
				if len(shadow17) > 0 {
					a, b := studioShade(m.V[vi], normals[vi], o, *lightSettings, mat)
					ds[k] -= math.Max(0, a-lightSettings.Ambient) * (1 - shadow17[vi])
					ss[k] -= b * (1 - shadow17[vi])
					ds[k] = math.Max(0, ds[k])
					ss[k] = math.Max(0, ss[k])
				}
			}
		}
		color := f.Color
		if !photo {
			color = RGB{185, 190, 203}
		}

		for y := y0; y <= y1; y++ {
			for x := x0; x <= x1; x++ {
				wa := edge(b, d, float64(x)+.5, float64(y)+.5) / area
				wb := edge(d, a, float64(x)+.5, float64(y)+.5) / area
				wc := 1 - wa - wb
				if wa < 0 || wb < 0 || wc < 0 {
					continue
				}
				depth := wa*a.Z + wb*b.Z + wc*d.Z
				i := y*w + x
				if depth > z[i] {
					z[i] = depth
					shade := wa*shades[f.A] + wb*shades[f.B] + wc*shades[f.C]
					cl := color
					if im != nil {
						u := wa*uv.Points[0].U + wb*uv.Points[1].U + wc*uv.Points[2].U
						v := wa*uv.Points[0].V + wb*uv.Points[1].V + wc*uv.Points[2].V
						cl = sampleTexture(im, u, v)
					}
					if lightSettings != nil {
						shade = wa*ds[0] + wb*ds[1] + wc*ds[2]
						spec := wa*ss[0] + wb*ss[1] + wc*ss[2]
						metal := 0.
						if fi < len(materials) {
							metal = materials[fi].Metallic
						}
						channel := func(v uint8) uint32 {
							return uint32(math.Max(0, math.Min(255, float64(v)*shade+spec*(255*(1-metal)+float64(v)*metal))))
						}
						pix[i] = channel(cl.R)<<16 | channel(cl.G)<<8 | channel(cl.B)
					} else {
						pix[i] = uint32(float64(cl.R)*shade)<<16 | uint32(float64(cl.G)*shade)<<8 | uint32(float64(cl.B)*shade)
					}
				}
			}
		}
	}
	if edit {
		for i, v := range p {
			x, y := int(v.X), int(v.Y)
			if x < 1 || x >= w-1 || y < 1 || y >= h-1 {
				continue
			}
			if i == selected || v.Z >= z[y*w+x]-.035 {
				cl := uint32(0xadc3d5)
				if i == selected {
					cl = 0xffa83e
				}
				for dy := -1; dy <= 1; dy++ {
					for dx := -1; dx <= 1; dx++ {
						put(x+dx, y+dy, cl)
					}
				}
			}
		}
	}
	return pix
}

// Area-weighted normals make rounded geometry appear smooth without moving vertices.
func smoothNormals(m Mesh) []Vec {
	n := make([]Vec, len(m.V))
	for _, f := range m.F {
		v := m.V[f.B].sub(m.V[f.A]).cross(m.V[f.C].sub(m.V[f.A]))
		for _, i := range []int{f.A, f.B, f.C} {
			n[i] = n[i].add(v)
		}
	}
	for i := range n {
		n[i] = n[i].norm()
	}
	return n
}

func sampleTexture(im image.Image, u, v float64) RGB {
	b := im.Bounds()
	if u < 0 || u > 1 {
		u -= math.Floor(u)
	}
	if v < 0 || v > 1 {
		v -= math.Floor(v)
	}
	x := b.Min.X + min(b.Dx()-1, int(u*float64(b.Dx())))
	y := b.Min.Y + min(b.Dy()-1, int((1-v)*float64(b.Dy())))
	c := color.NRGBAModel.Convert(im.At(x, y)).(color.NRGBA)
	return RGB{c.R, c.G, c.B}
}
