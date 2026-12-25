const MAX_OBJ_CHARS = 24 * 1024 * 1024;
const MAX_MTL_CHARS = 2 * 1024 * 1024;
const MAX_VERTICES = 250000;
const MAX_TRIANGLES = 250000;

function readObj(source) {
  if (typeof source !== "string" || !source.trim() || source.length > MAX_OBJ_CHARS) {
    throw new TypeError("OBJ data is empty or exceeds the safe limit.");
  }
  const vertices = [];
  const vertexColors = [];
  const groups = new Map();
  let materialName = "";
  const getGroup = () => {
    if (!groups.has(materialName)) groups.set(materialName, { materialName, faces: [] });
    return groups.get(materialName);
  };
  for (const rawLine of source.split(/\r\n?|\n/)) {
    const line = rawLine.split("#", 1)[0].trim();
    if (!line) continue;
    const fields = line.split(/\s+/);
    if (fields[0] === "v") {
      if (fields.length < 4 || vertices.length >= MAX_VERTICES) {
        throw new TypeError("OBJ vertex data is invalid or too large.");
      }
      const vertex = fields.slice(1, 4).map(Number);
      if (vertex.some(value => !Number.isFinite(value))) throw new TypeError("OBJ contains a non-finite vertex.");
      vertices.push(vertex);
      // TripoSR's OBJ exporter appends normalized RGB to xyz. A lone extra value is the standard OBJ w coordinate.
      const color = fields.length === 7 ? fields.slice(4).map(Number) : null;
      vertexColors.push(color?.every(value => Number.isFinite(value) && value >= 0 && value <= 1) ? color : null);
    } else if (fields[0] === "usemtl") {
      materialName = fields.slice(1).join(" ").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60);
      if (!materialName) throw new TypeError("OBJ material name is empty.");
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
      const group = getGroup();
      for (let index = 1; index < polygon.length - 1; index++) {
        if (group.faces.length >= MAX_TRIANGLES) throw new TypeError("OBJ contains too many triangles.");
        group.faces.push([polygon[0], polygon[index], polygon[index + 1]]);
      }
    }
  }
  const triangleCount = [...groups.values()].reduce((sum, group) => sum + group.faces.length, 0);
  if (vertices.length < 3 || triangleCount < 1) throw new TypeError("OBJ does not contain a usable 3D mesh.");
  if (triangleCount > MAX_TRIANGLES) throw new TypeError("OBJ contains too many triangles.");
  return { vertices, groups, vertexColors };
}

function normalizeVertices(vertices) {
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
    throw new TypeError("OBJ has no measurable 3D size.");
  }
  return vertices.map(vertex => vertex.map((value, axis) => ((value - center[axis]) / largestDimension) * 100));
}

function parseMtlMaterials(source) {
  if (source === undefined || source === null || source === "") return new Map();
  if (typeof source !== "string" || source.length > MAX_MTL_CHARS) throw new TypeError("MTL data exceeds the safe limit.");
  const materials = new Map();
  let current = null;
  const finish = () => {
    if (!current) return;
    current.alphaMode = current.baseColorFactor[3] < 1 ? "BLEND" : "OPAQUE";
    materials.set(current.name, current);
  };
  for (const rawLine of source.split(/\r\n?|\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const [directive, ...values] = line.split(/\s+/);
    if (directive === "newmtl") {
      finish();
      const name = values.join(" ").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60);
      if (!name) throw new TypeError("MTL material name is empty.");
      current = { name, baseColorFactor: [0.3, 0.91, 0.83, 1], metallicFactor: 0, roughnessFactor: 1 };
      continue;
    }
    if (!current || !["Kd", "d", "Tr", "Pm", "Pr"].includes(directive)) continue;
    const parsed = values.map(Number);
    if (parsed.some(value => !Number.isFinite(value))) throw new TypeError("MTL material values must be finite numbers.");
    if (directive === "Kd") {
      if (parsed.length !== 3 || parsed.some(value => value < 0 || value > 1)) throw new TypeError("MTL diffuse color must contain three values from zero to one.");
      current.baseColorFactor = [...parsed, current.baseColorFactor[3]];
    } else if (directive === "d" || directive === "Tr") {
      if (parsed.length !== 1 || parsed[0] < 0 || parsed[0] > 1) throw new TypeError("MTL opacity must be between zero and one.");
      current.baseColorFactor[3] = directive === "Tr" ? 1 - parsed[0] : parsed[0];
    } else {
      if (parsed.length !== 1 || parsed[0] < 0 || parsed[0] > 1) throw new TypeError("MTL PBR values must be between zero and one.");
      if (directive === "Pm") current.metallicFactor = parsed[0];
      else current.roughnessFactor = parsed[0];
    }
  }
  finish();
  return materials;
}

const DEFAULT_COLOR = [0.3, 0.91, 0.83, 1];

function faceColorsFromVertices(faces, vertexColors, defaultColor = DEFAULT_COLOR) {
  if (!faces.some(face => face.some(index => vertexColors[index] !== null))) return null;
  return faces.map(face => {
    const [first, second, third] = face.map(index => vertexColors[index] || defaultColor);
    return [0, 1, 2].map(channel => (first[channel] + second[channel] + third[channel]) / 3);
  });
}

export function parseObjMesh(source) {
  const { vertices, groups, vertexColors } = readObj(source);
  const normalizedVertices = normalizeVertices(vertices);
  const faces = [...groups.values()].flatMap(group => group.faces);
  const faceColors = faceColorsFromVertices(faces, vertexColors);
  const mesh = { vertices: normalizedVertices, faces, units: "mm", nominalSizeMm: 100 };
  if (faceColors) mesh.faceColors = faceColors;
  return mesh;
}

export function parseObjScene(source, materialSource = "") {
  const { vertices, groups, vertexColors } = readObj(source);
  const normalizedVertices = normalizeVertices(vertices);
  const materials = parseMtlMaterials(materialSource);
  return [...groups.values()].map(group => {
    const remap = new Map();
    const partVertices = [];
    const faces = group.faces.map(face => face.map(index => {
      if (!remap.has(index)) {
        remap.set(index, partVertices.length);
        partVertices.push(normalizedVertices[index]);
      }
      return remap.get(index);
    }));
    const baseMaterial = materials.get(group.materialName) || (group.materialName ? {
      name: group.materialName, baseColorFactor: DEFAULT_COLOR.slice(), metallicFactor: 0, roughnessFactor: 1
    } : null);
    const faceColors = faceColorsFromVertices(group.faces, vertexColors, baseMaterial?.baseColorFactor);
    const material = faceColors ? { ...baseMaterial, faceColors } : baseMaterial;
    return {
      name: group.materialName || "Imported OBJ",
      material,
      mesh: { vertices: partVertices, faces, units: "mm", nominalSizeMm: 100 }
    };
  });
}
