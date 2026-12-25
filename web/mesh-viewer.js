const MAX_TRIANGLES = 250000;
const MAX_VERTICES = 250000;

export function packMeshTriangles(mesh, aspect = 1, zoom = 1) {
  if (!mesh || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.faces) ||
      !mesh.vertices.length || mesh.vertices.length > MAX_VERTICES || !mesh.faces.length ||
      !Number.isFinite(aspect) || aspect <= 0 || !Number.isFinite(zoom) || zoom < 0.5 || zoom > 2) {
    throw new TypeError("A non-empty 3D mesh, positive aspect ratio, and preview zoom from 0.5 to 2 are required.");
  }
  let triangleCount = 0;
  for (const face of mesh.faces) {
    if (!Array.isArray(face) || face.length < 3) throw new TypeError("Mesh face is invalid.");
    triangleCount += face.length - 2;
    if (triangleCount > MAX_TRIANGLES) throw new TypeError("Mesh exceeds the solid preview triangle limit.");
  }
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (const vertex of mesh.vertices) {
    if (!Array.isArray(vertex) || vertex.length < 3 ||
        !Number.isFinite(vertex[0]) || !Number.isFinite(vertex[1]) || !Number.isFinite(vertex[2])) {
      throw new TypeError("Mesh contains an invalid vertex.");
    }
    for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], vertex[axis]);
      maximum[axis] = Math.max(maximum[axis], vertex[axis]);
    }
  }
  const center = minimum.map((value, axis) => (value + maximum[axis]) / 2);
  const span = Math.max(maximum[0] - minimum[0], maximum[1] - minimum[1], maximum[2] - minimum[2]);
  if (!Number.isFinite(span) || span <= 1e-9) throw new TypeError("Mesh has no measurable 3D size.");
  const scale = 1.65 / span * zoom;
  const data = new Float32Array(triangleCount * 18);
  if (mesh.faceColors !== undefined && (!Array.isArray(mesh.faceColors) || mesh.faceColors.length !== mesh.faces.length)) {
    throw new TypeError("Mesh face material colors do not match its faces.");
  }
  const colors = new Float32Array(triangleCount * 9);
  let offset = 0;
  let colorOffset = 0;
  const writeVertex = (vertex, normal) => {
    data[offset++] = (vertex[0] - center[0]) * scale * aspect;
    data[offset++] = (vertex[1] - center[1]) * scale;
    data[offset++] = -((vertex[2] - center[2]) / span) * 1.6;
    data[offset++] = normal[0];
    data[offset++] = normal[1];
    data[offset++] = normal[2];
  };
  for (let faceIndex = 0; faceIndex < mesh.faces.length; faceIndex++) {
    const face = mesh.faces[faceIndex];
    const faceColor = mesh.faceColors?.[faceIndex] || [0.3, 0.91, 0.83];
    if (!Array.isArray(faceColor) || faceColor.length < 3 || faceColor.slice(0, 3).some(value => !Number.isFinite(value) || value < 0 || value > 1)) {
      throw new TypeError("Mesh face material color is invalid.");
    }
    for (let index = 1; index < face.length - 1; index++) {
      const indices = [face[0], face[index], face[index + 1]];
      if (indices.some(vertexIndex => !Number.isSafeInteger(vertexIndex) ||
          vertexIndex < 0 || vertexIndex >= mesh.vertices.length)) {
        throw new TypeError("Mesh face index is out of range.");
      }
      const a = mesh.vertices[indices[0]], b = mesh.vertices[indices[1]], c = mesh.vertices[indices[2]];
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const normal = [
        ab[1] * ac[2] - ab[2] * ac[1],
        ab[2] * ac[0] - ab[0] * ac[2],
        ab[0] * ac[1] - ab[1] * ac[0]
      ];
      const length = Math.hypot(normal[0], normal[1], normal[2]);
      if (length > 1e-12) {
        for (let axis = 0; axis < 3; axis++) normal[axis] /= length;
      } else {
        normal[0] = 0; normal[1] = 0; normal[2] = 1;
      }
      for (const vertexIndex of indices) {
        writeVertex(mesh.vertices[vertexIndex], normal);
        colors[colorOffset++] = faceColor[0];
        colors[colorOffset++] = faceColor[1];
        colors[colorOffset++] = faceColor[2];
      }
    }
  }
  return { data, colors, vertexCount: data.length / 6, triangleCount, center, span, scale };
}
