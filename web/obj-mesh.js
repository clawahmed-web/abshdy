const MAX_OBJ_CHARS = 24 * 1024 * 1024;
const MAX_VERTICES = 250000;
const MAX_TRIANGLES = 250000;

export function parseObjMesh(source) {
  if (typeof source !== "string" || !source.trim() || source.length > MAX_OBJ_CHARS) {
    throw new TypeError("OBJ data is empty or exceeds the safe limit.");
  }
  const vertices = [];
  const faces = [];
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const fields = line.split(/\s+/);
    if (fields[0] === "v") {
      if (fields.length < 4 || vertices.length >= MAX_VERTICES) {
        throw new TypeError("OBJ vertex data is invalid or too large.");
      }
      const vertex = fields.slice(1, 4).map(Number);
      if (vertex.some(value => !Number.isFinite(value))) {
        throw new TypeError("OBJ contains a non-finite vertex.");
      }
      vertices.push(vertex);
    } else if (fields[0] === "f") {
      if (fields.length < 4) throw new TypeError("OBJ contains a face with fewer than three vertices.");
      const polygon = fields.slice(1).map(token => {
        const rawIndex = token.split("/")[0];
        if (!/^-?\d+$/.test(rawIndex)) throw new TypeError("OBJ face index is invalid.");
        const parsed = Number(rawIndex);
        if (!Number.isSafeInteger(parsed) || parsed === 0) throw new TypeError("OBJ face index is invalid.");
        const index = parsed > 0 ? parsed - 1 : vertices.length + parsed;
        if (index < 0 || index >= vertices.length) throw new TypeError("OBJ face index is out of range.");
        return index;
      });
      for (let index = 1; index < polygon.length - 1; index++) {
        if (faces.length >= MAX_TRIANGLES) throw new TypeError("OBJ contains too many triangles.");
        faces.push([polygon[0], polygon[index], polygon[index + 1]]);
      }
    }
  }
  if (vertices.length < 4 || faces.length < 4) {
    throw new TypeError("OBJ does not contain a usable 3D mesh.");
  }
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (const vertex of vertices) {
    for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], vertex[axis]);
      maximum[axis] = Math.max(maximum[axis], vertex[axis]);
    }
  }
  const center = minimum.map((value, axis) => (value + maximum[axis]) / 2);
  const largestDimension = Math.max(maximum[0] - minimum[0], maximum[1] - minimum[1], maximum[2] - minimum[2]);
  if (!Number.isFinite(largestDimension) || largestDimension <= 1e-9) {
    throw new TypeError("OBJ has no measurable 3D volume.");
  }
  const normalizedVertices = vertices.map(vertex =>
    vertex.map((value, axis) => ((value - center[axis]) / largestDimension) * 100));
  return { vertices: normalizedVertices, faces, units: "mm", nominalSizeMm: 100 };
}
