export function buildPhotoRelief(image, options = {}) {
  const width = Number(image?.width);
  const height = Number(image?.height);
  const data = image?.data;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      !data || data.length !== width * height * 4) {
    throw new TypeError("A valid RGBA image is required.");
  }
  const bounded = (value, fallback, min, max, name) => {
    const number = value === undefined ? fallback : Number(value);
    if (!Number.isFinite(number)) throw new TypeError(name + " must be finite.");
    return Math.max(min, Math.min(max, number));
  };
  const widthMm = bounded(options.widthMm, 100, 30, 200, "widthMm");
  const heightMm = bounded(options.heightMm, widthMm * height / width, 30, 200, "heightMm");
  const reliefMm = bounded(options.reliefMm, 5, 0.5, 15, "reliefMm");
  const baseMm = bounded(options.baseMm, 2, 0.8, 6, "baseMm");
  const contrast = bounded(options.contrast, 1.25, 0.5, 2.5, "contrast");
  const samples = Math.round(bounded(options.samples, 56, 2, 96, "samples"));
  const columns = Math.max(2, Math.round(samples * Math.min(1, width / height)));
  const rows = Math.max(2, Math.round(samples * Math.min(1, height / width)));
  const vertices = [];
  const topFaces = [];
  const bottomFaces = [];
  const faces = [];
  const topIndex = (x, y) => y * columns + x;
  const bottomOffset = columns * rows;
  const bottomIndex = (x, y) => bottomOffset + y * columns + x;
  for (let y = 0; y < rows; y++) {
    const imageY = Math.round((rows - 1 - y) * (height - 1) / (rows - 1));
    for (let x = 0; x < columns; x++) {
      const imageX = Math.round(x * (width - 1) / (columns - 1));
      const offset = (imageY * width + imageX) * 4;
      const luminance = (0.2126 * data[offset] + 0.7152 * data[offset + 1] + 0.0722 * data[offset + 2]) / 255;
      let shade = Math.max(0, Math.min(1, (luminance - 0.5) * contrast + 0.5));
      if (options.invert === true) shade = 1 - shade;
      vertices.push([
        (x / (columns - 1) - 0.5) * widthMm,
        (y / (rows - 1) - 0.5) * heightMm,
        baseMm + shade * reliefMm
      ]);
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      vertices.push([
        (x / (columns - 1) - 0.5) * widthMm,
        (y / (rows - 1) - 0.5) * heightMm,
        0
      ]);
    }
  }
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < columns - 1; x++) {
      const a = topIndex(x, y), b = topIndex(x + 1, y);
      const c = topIndex(x + 1, y + 1), d = topIndex(x, y + 1);
      topFaces.push([a, b, c], [a, c, d]);
      bottomFaces.push(
        [bottomIndex(x, y), bottomIndex(x + 1, y + 1), bottomIndex(x + 1, y)],
        [bottomIndex(x, y), bottomIndex(x, y + 1), bottomIndex(x + 1, y + 1)]
      );
    }
  }
  faces.push(...topFaces, ...bottomFaces);
  const perimeter = [];
  for (let x = 0; x < columns; x++) perimeter.push([x, 0]);
  for (let y = 1; y < rows; y++) perimeter.push([columns - 1, y]);
  for (let x = columns - 2; x >= 0; x--) perimeter.push([x, rows - 1]);
  for (let y = rows - 2; y > 0; y--) perimeter.push([0, y]);
  for (let i = 0; i < perimeter.length; i++) {
    const [x1, y1] = perimeter[i], [x2, y2] = perimeter[(i + 1) % perimeter.length];
    const topA = topIndex(x1, y1), topB = topIndex(x2, y2);
    const bottomA = bottomIndex(x1, y1), bottomB = bottomIndex(x2, y2);
    faces.push([topA, bottomA, bottomB], [topA, bottomB, topB]);
  }
  return {
    vertices, faces, topFaceCount: topFaces.length,
    dimensions: { widthMm, heightMm, depthMm: baseMm + reliefMm },
    grid: { columns, rows }
  };
}

export function validateClosedMesh(mesh) {
  const errors = [];
  if (!Array.isArray(mesh?.vertices) || mesh.vertices.length < 4 ||
      !Array.isArray(mesh?.faces) || mesh.faces.length < 4) {
    return { valid: false, errors: ["Mesh has no usable vertices or faces."] };
  }
  if (mesh.vertices.some(vertex => !Array.isArray(vertex) || vertex.length !== 3 ||
      vertex.some(value => !Number.isFinite(value)))) {
    return { valid: false, errors: ["Mesh contains a non-finite vertex."] };
  }
  const edges = new Map();
  let signedVolume = 0;
  for (const face of mesh.faces) {
    if (!Array.isArray(face) || face.length !== 3 ||
        face.some(index => !Number.isInteger(index) || index < 0 || index >= mesh.vertices.length)) {
      errors.push("Mesh contains an invalid triangle.");
      break;
    }
    const [a, b, c] = face.map(index => mesh.vertices[index]);
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cross = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0]
    ];
    if (Math.hypot(...cross) < 1e-10) {
      errors.push("Mesh contains a zero-area triangle.");
      break;
    }
    signedVolume += (
      a[0] * (b[1] * c[2] - b[2] * c[1]) +
      a[1] * (b[2] * c[0] - b[0] * c[2]) +
      a[2] * (b[0] * c[1] - b[1] * c[0])
    ) / 6;
    for (let i = 0; i < 3; i++) {
      const first = face[i], second = face[(i + 1) % 3];
      const key = first < second ? first + ":" + second : second + ":" + first;
      const edge = edges.get(key) || { count: 0, winding: 0 };
      edge.count++;
      edge.winding += first < second ? 1 : -1;
      edges.set(key, edge);
    }
  }
  if (errors.length) return { valid: false, errors };
  const badEdges = [...edges.values()].filter(edge => edge.count !== 2 || edge.winding !== 0).length;
  if (badEdges) errors.push("Mesh is not closed or has inconsistent face winding on " + badEdges + " edges.");
  if (signedVolume <= 1e-10) errors.push("Mesh faces are not wound outward.");
  return { valid: errors.length === 0, errors, triangles: mesh.faces.length, checkedEdges: edges.size, signedVolumeMm3: signedVolume };
}

export function exportBinaryStl(mesh, { header = "Abshdy photo relief; units=mm" } = {}) {
  const validation = validateClosedMesh(mesh);
  if (!validation.valid) throw new TypeError(validation.errors.join(" "));
  if (mesh.faces.length > 0xffffffff) throw new RangeError("Mesh has too many triangles for binary STL.");
  if (typeof header !== "string" || header.length > 4096) throw new TypeError("STL header text is invalid.");
  const bytes = new Uint8Array(84 + mesh.faces.length * 50);
  bytes.set(new TextEncoder().encode(header).subarray(0, 80));
  const view = new DataView(bytes.buffer);
  view.setUint32(80, mesh.faces.length, true);
  let offset = 84;
  for (const face of mesh.faces) {
    const [a, b, c] = face.map(index => mesh.vertices[index]);
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const normal = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0]
    ];
    const length = Math.hypot(...normal);
    for (const component of normal) {
      view.setFloat32(offset, component / length, true);
      offset += 4;
    }
    for (const vertex of [a, b, c]) {
      for (const component of vertex) {
        view.setFloat32(offset, component, true);
        offset += 4;
      }
    }
    view.setUint16(offset, 0, true);
    offset += 2;
  }
  return bytes;
}
