const MAX_OBJECTS = 64;
const MAX_VERTICES = 250000;
const MAX_TRIANGLES = 250000;

function makeUvSphere() {
  const vertices = [[0, 10, 0]];
  const faces = [];
  const columns = 32;
  const rings = 16;
  for (let row = 1; row < rings; row++) {
    const latitude = Math.PI * row / rings;
    for (let column = 0; column < columns; column++) {
      const longitude = 2 * Math.PI * column / columns;
      vertices.push([
        10 * Math.sin(latitude) * Math.cos(longitude),
        10 * Math.cos(latitude),
        10 * Math.sin(latitude) * Math.sin(longitude)
      ]);
    }
  }
  const bottom = vertices.length;
  vertices.push([0, -10, 0]);
  for (let column = 0; column < columns; column++) {
    const next = (column + 1) % columns;
    faces.push([0, 1 + next, 1 + column]);
  }
  for (let row = 0; row < rings - 2; row++) {
    const upper = 1 + row * columns;
    const lower = upper + columns;
    for (let column = 0; column < columns; column++) {
      const next = (column + 1) % columns;
      const a = upper + column;
      const b = upper + next;
      const c = lower + next;
      const d = lower + column;
      faces.push([a, b, c], [a, c, d]);
    }
  }
  const lastRing = 1 + (rings - 2) * columns;
  for (let column = 0; column < columns; column++) {
    const next = (column + 1) % columns;
    faces.push([lastRing + column, lastRing + next, bottom]);
  }
  return { vertices, faces };
}

function makeCylinder() {
  const vertices = [];
  const faces = [];
  const columns = 48;
  for (let ring = 0; ring < 2; ring++) {
    for (let column = 0; column < columns; column++) {
      const angle = 2 * Math.PI * column / columns;
      vertices.push([10 * Math.cos(angle), ring === 0 ? -10 : 10, 10 * Math.sin(angle)]);
    }
  }
  for (let column = 0; column < columns; column++) {
    const next = (column + 1) % columns;
    faces.push([column, columns + column, columns + next, next]);
  }
  faces.push(Array.from({ length: columns }, (_, index) => index));
  faces.push(Array.from({ length: columns }, (_, index) => columns + columns - 1 - index));
  return { vertices, faces };
}

export function createPrimitiveMesh(shape) {
  if (shape === "Sphere") return makeUvSphere();
  if (shape === "Cylinder") return makeCylinder();
  if (shape !== "Box") throw new TypeError("Choose Box, Sphere, or Cylinder.");
  return {
    vertices: [
      [-10,-10,-10], [10,-10,-10], [10,10,-10], [-10,10,-10],
      [-10,-10,10], [10,-10,10], [10,10,10], [-10,10,10]
    ],
    faces: [[0,3,2,1], [4,5,6,7], [0,1,5,4], [3,7,6,2], [0,4,7,3], [1,2,6,5]]
  };
}

function assertMesh(mesh) {
  if (!mesh || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.faces) ||
      mesh.vertices.length < 3 || mesh.faces.length < 1 ||
      mesh.vertices.length > MAX_VERTICES || mesh.faces.length > MAX_TRIANGLES) {
    throw new TypeError("Choose a usable mesh within the editor limits.");
  }
  for (const vertex of mesh.vertices) {
    if (!Array.isArray(vertex) || vertex.length < 3 || vertex.slice(0, 3).some(value => !Number.isFinite(value))) {
      throw new TypeError("Mesh contains an invalid vertex.");
    }
  }
  let triangles = 0;
  for (const face of mesh.faces) {
    if (!Array.isArray(face) || face.length < 3) throw new TypeError("Mesh contains an invalid face.");
    triangles += face.length - 2;
    if (triangles > MAX_TRIANGLES || face.some(index => !Number.isSafeInteger(index) || index < 0 || index >= mesh.vertices.length)) {
      throw new TypeError("Mesh face exceeds the editor limits.");
    }
  }
}

function normalizeMeshMaterial(material) {
  if (material === null || material === undefined) return null;
  if (!material || typeof material !== "object" || Array.isArray(material)) {
    throw new TypeError("Mesh material data is invalid.");
  }
  const color = material.baseColorFactor ?? [0.3, 0.91, 0.83, 1];
  if (!Array.isArray(color) || color.length !== 4 || color.some(value => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new TypeError("Mesh material color must contain four values from zero to one.");
  }
  const metallicFactor = material.metallicFactor ?? 0;
  const roughnessFactor = material.roughnessFactor ?? 1;
  if (![metallicFactor, roughnessFactor].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
    throw new TypeError("Mesh metallic and roughness values must be from zero to one.");
  }
  const alphaMode = material.alphaMode ?? "OPAQUE";
  const alphaCutoff = material.alphaCutoff ?? 0.5;
  if (!["OPAQUE", "MASK", "BLEND"].includes(alphaMode) || !Number.isFinite(alphaCutoff) || alphaCutoff < 0 || alphaCutoff > 1) {
    throw new TypeError("Mesh material alpha settings are invalid.");
  }
  let baseColorTexture = null;
  if (material.baseColorTexture !== null && material.baseColorTexture !== undefined) {
    const texture = material.baseColorTexture;
    if (!texture || typeof texture !== "object" || !["image/png", "image/jpeg", "image/webp"].includes(texture.mimeType) ||
        !(texture.bytes instanceof Uint8Array) || texture.bytes.length > 8 * 1024 * 1024 ||
        !Number.isSafeInteger(texture.texCoord ?? 0) || (texture.texCoord ?? 0) < 0) {
      throw new TypeError("Embedded mesh texture data is invalid or too large.");
    }
    baseColorTexture = { mimeType: texture.mimeType, bytes: texture.bytes.slice(), texCoord: texture.texCoord ?? 0 };
  }
  return {
    name: String(material.name || "").replace(/[\r\n\u0000-\u001f]/g, " ").slice(0, 60),
    baseColorFactor: color.slice(), metallicFactor, roughnessFactor, alphaMode, alphaCutoff,
    doubleSided: material.doubleSided === true, baseColorTexture
  };
}

export function createMeshObject(mesh, { id, name = "Object", kind = "mesh", primitiveShape = null, material = null } = {}) {
  if (typeof id !== "string" || !id || id.length > 100) throw new TypeError("A mesh object ID is required.");
  if (primitiveShape !== null && !["Box", "Sphere", "Cylinder"].includes(primitiveShape)) {
    throw new TypeError("Choose a supported primitive shape.");
  }
  assertMesh(mesh);
  const safeName = String(name).replace(/[\r\n\u0000-\u001f]/g, " ").trim().slice(0, 60) || "Object";
  return {
    id,
    name: safeName,
    kind,
    primitiveShape,
    material: normalizeMeshMaterial(material),
    mesh,
    transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }
  };
}

export function appendMeshObject(objects, object) {
  if (!Array.isArray(objects) || objects.length >= MAX_OBJECTS) throw new TypeError("The scene can contain at most 64 objects.");
  if (objects.some(item => item.id === object.id)) throw new TypeError("Object IDs must be unique.");
  assertMesh(object.mesh);
  const totalVertices = objects.reduce((sum, item) => sum + item.mesh.vertices.length, object.mesh.vertices.length);
  const totalTriangles = objects.reduce((sum, item) => sum + item.mesh.faces.reduce((count, face) => count + face.length - 2, 0),
    object.mesh.faces.reduce((count, face) => count + face.length - 2, 0));
  if (totalVertices > MAX_VERTICES || totalTriangles > MAX_TRIANGLES) {
    throw new TypeError("The combined scene exceeds the safe mesh limits.");
  }
  return [...objects, object];
}

export function duplicateMeshObject(objects, id, newId) {
  const source = objects.find(object => object.id === id);
  if (!source) throw new TypeError("Select an object to duplicate.");
  const positionX = source.transform.position[0];
  const offsetX = positionX + 20 > 1000 ? -20 : 20;
  const copy = {
    ...source,
    id: newId,
    name: (source.name + " copy").slice(0, 60),
    transform: {
      position: [positionX + offsetX, ...source.transform.position.slice(1)],
      rotation: [...source.transform.rotation],
      scale: [...source.transform.scale]
    }
  };
  return appendMeshObject(objects, copy);
}

export function removeMeshObject(objects, id) {
  if (!objects.some(object => object.id === id)) throw new TypeError("Select an object to remove.");
  return objects.filter(object => object.id !== id);
}

function rotateRadians([x0, y0, z0], [rx, ry, rz]) {
  let x = x0, y = y0, z = z0;
  let nextY = y * Math.cos(rx) - z * Math.sin(rx);
  let nextZ = y * Math.sin(rx) + z * Math.cos(rx);
  y = nextY; z = nextZ;
  const nextX = x * Math.cos(ry) + z * Math.sin(ry);
  nextZ = -x * Math.sin(ry) + z * Math.cos(ry);
  x = nextX; z = nextZ;
  return [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz), z];
}

function transformObjectVertex(vertex, transform) {
  const scale = transform?.scale || [1, 1, 1];
  const rotation = transform?.rotation || [0, 0, 0];
  const position = transform?.position || [0, 0, 0];
  if (scale.length !== 3 || rotation.length !== 3 || position.length !== 3 ||
      [...scale, ...rotation, ...position].some(value => !Number.isFinite(value)) ||
      scale.some(value => value <= 0 || value > 100) || position.some(value => Math.abs(value) > 1000) ||
      rotation.some(value => Math.abs(value) > 3600)) {
    throw new TypeError("Object transform is outside the editor limits.");
  }
  const scaled = vertex.slice(0, 3).map((value, axis) => value * scale[axis]);
  const rotated = rotateRadians(scaled, rotation.map(value => value * Math.PI / 180));
  return rotated.map((value, axis) => value + position[axis]);
}

function getMeshBounds(mesh) {
  assertMesh(mesh);
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (const vertex of mesh.vertices) {
    for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], vertex[axis]);
      maximum[axis] = Math.max(maximum[axis], vertex[axis]);
    }
  }
  return { minimum, maximum, center: minimum.map((value, axis) => (value + maximum[axis]) / 2) };
}

function getPrimitiveDimensions(object, shape) {
  if (!object || object.primitiveShape !== shape) return null;
  transformObjectVertex([0, 0, 0], object.transform);
  const { minimum, maximum } = getMeshBounds(object.mesh);
  return minimum.map((value, axis) => (maximum[axis] - value) * object.transform.scale[axis]);
}

export function getBoxDimensions(object) {
  return getPrimitiveDimensions(object, "Box");
}

export function getSphereDimensions(object) {
  return getPrimitiveDimensions(object, "Sphere");
}

export function getCylinderDimensions(object) {
  return getPrimitiveDimensions(object, "Cylinder");
}

function setPrimitiveDimensions(objects, objectId, dimensions, shape) {
  const object = objects.find(item => item.id === objectId);
  if (!object || object.primitiveShape !== shape) throw new TypeError("Select a " + shape + " primitive to edit its dimensions.");
  if (!Array.isArray(dimensions) || dimensions.length !== 3 ||
      dimensions.some(value => !Number.isFinite(value) || value < 0.5 || value > 1000)) {
    throw new TypeError(shape + " dimensions must be between 0.5 and 1000 mm.");
  }
  transformObjectVertex([0, 0, 0], object.transform);
  const { minimum, maximum, center } = getMeshBounds(object.mesh);
  const current = minimum.map((value, axis) => (maximum[axis] - value) * object.transform.scale[axis]);
  if (current.some(value => !Number.isFinite(value) || value <= 0)) {
    throw new TypeError(shape + " has no measurable dimensions.");
  }
  const factors = dimensions.map((value, axis) => value / current[axis]);
  const mesh = {
    vertices: object.mesh.vertices.map(vertex => vertex.map((value, axis) => center[axis] + (value - center[axis]) * factors[axis])),
    faces: object.mesh.faces
  };
  assertMesh(mesh);
  return objects.map(item => item === object ? { ...item, mesh } : item);
}

export function setBoxDimensions(objects, objectId, dimensions) {
  return setPrimitiveDimensions(objects, objectId, dimensions, "Box");
}

export function setSphereDimensions(objects, objectId, dimensions) {
  return setPrimitiveDimensions(objects, objectId, dimensions, "Sphere");
}

export function setCylinderDimensions(objects, objectId, dimensions) {
  return setPrimitiveDimensions(objects, objectId, dimensions, "Cylinder");
}

function inverseRotateRadians([x0, y0, z0], [rx, ry, rz]) {
  let x = x0, y = y0, z = z0;
  const nextX = x * Math.cos(rz) + y * Math.sin(rz);
  const nextY = -x * Math.sin(rz) + y * Math.cos(rz);
  x = nextX; y = nextY;
  const rotatedX = x * Math.cos(ry) - z * Math.sin(ry);
  const rotatedZ = x * Math.sin(ry) + z * Math.cos(ry);
  x = rotatedX; z = rotatedZ;
  return [x, y * Math.cos(rx) + z * Math.sin(rx), -y * Math.sin(rx) + z * Math.cos(rx)];
}

function sceneProjection(objects, camera = null) {
  const zoom = camera?.zoom ?? 1;
  if (!Number.isFinite(zoom) || zoom < 0.5 || zoom > 2) throw new TypeError("Preview zoom must be between 0.5 and 2.");
  if (!Array.isArray(objects) || objects.length > MAX_OBJECTS) throw new TypeError("Scene object list is invalid.");
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  let vertexCount = 0;
  for (const object of objects) {
    assertMesh(object.mesh);
    vertexCount += object.mesh.vertices.length;
    if (vertexCount > MAX_VERTICES) throw new TypeError("Scene has too many vertices.");
    for (let index = 0; index < object.mesh.vertices.length; index++) {
      const vertex = viewVertex(object, index, camera);
      for (let axis = 0; axis < 3; axis++) {
        minimum[axis] = Math.min(minimum[axis], vertex[axis]);
        maximum[axis] = Math.max(maximum[axis], vertex[axis]);
      }
    }
  }
  const center = minimum.map((value, axis) => (value + maximum[axis]) / 2);
  const span = Math.max(...maximum.map((value, axis) => value - minimum[axis]));
  if (!Number.isFinite(span) || span <= 1e-9) throw new TypeError("Mesh has no measurable 3D size.");
  return { center, span, scale: 1.65 / span * zoom };
}

function viewVertex(object, index, camera = null) {
  const local = object.mesh.vertices[index];
  if (!local) throw new TypeError("Select a vertex on the current mesh.");
  const world = transformObjectVertex(local, object.transform);
  return camera ? rotateRadians(world, [camera.rx || 0, camera.ry || 0, camera.rz || 0]) : world;
}

export function getMeshVertexInView(objects, objectId, index, camera = null) {
  const object = objects.find(item => item.id === objectId);
  if (!object || !Number.isSafeInteger(index) || index < 0 || index >= object.mesh.vertices.length) return null;
  return viewVertex(object, index, camera);
}

export function pickMeshVertex(objects, objectId, camera, width, height, x, y, radius = 20) {
  if (![width, height, x, y, radius].every(Number.isFinite) || width <= 0 || height <= 0 || radius <= 0) {
    throw new TypeError("Vertex selection coordinates are invalid.");
  }
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("Select an object before editing its shape.");
  const { center, span, scale } = sceneProjection(objects, camera);
  const aspect = height / width;
  let best = null;
  for (let index = 0; index < object.mesh.vertices.length; index++) {
    const vertex = viewVertex(object, index, camera);
    const px = ((vertex[0] - center[0]) * scale * aspect * 0.5 + 0.5) * width;
    const py = (0.5 - (vertex[1] - center[1]) * scale * 0.5) * height;
    const distanceSquared = (px - x) ** 2 + (py - y) ** 2;
    if (distanceSquared > radius * radius) continue;
    const depth = -((vertex[2] - center[2]) / span) * 1.6;
    if (!best || distanceSquared < best.distanceSquared - 0.01 ||
        (Math.abs(distanceSquared - best.distanceSquared) <= 0.01 && depth < best.depth)) {
      best = { index, x: px, y: py, depth, distanceSquared };
    }
  }
  return best;
}

export function createMeshVertexDragContext(objects, objectId, index, camera) {
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("Select an object before editing its shape.");
  const view = viewVertex(object, index, camera);
  const { center, span, scale } = sceneProjection(objects, camera);
  return {
    objectId, index, camera: camera ? { ...camera } : null,
    transform: {
      position: [...object.transform.position],
      rotation: [...object.transform.rotation],
      scale: [...object.transform.scale]
    },
    center, span, scale, viewZ: view[2]
  };
}

export function moveMeshVertexInView(objects, context, x, y, width, height) {
  if (!context || ![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new TypeError("Vertex movement coordinates are invalid.");
  }
  const object = objects.find(item => item.id === context.objectId);
  if (!object || !object.mesh.vertices[context.index]) throw new TypeError("The selected mesh vertex no longer exists.");
  const aspect = height / width;
  const view = [
    context.center[0] + (x / width * 2 - 1) / (context.scale * aspect),
    context.center[1] + (1 - y / height * 2) / context.scale,
    context.viewZ
  ];
  const world = context.camera ? inverseRotateRadians(view, [context.camera.rx || 0, context.camera.ry || 0, context.camera.rz || 0]) : view;
  const translated = world.map((value, axis) => value - context.transform.position[axis]);
  const unrotated = inverseRotateRadians(translated, context.transform.rotation.map(value => value * Math.PI / 180));
  const local = unrotated.map((value, axis) => value / context.transform.scale[axis]);
  return setMeshVertex(objects, context.objectId, context.index, local);
}

export function createMeshObjectDragContext(objects, objectId, camera, width, height, x, y) {
  if (![width, height, x, y].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new TypeError("Object movement coordinates are invalid.");
  }
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("Select an object before moving it.");
  transformObjectVertex([0, 0, 0], object.transform);
  const { center, scale } = sceneProjection(objects, camera);
  return {
    objectId,
    camera: camera ? { ...camera } : null,
    transform: {
      position: [...object.transform.position],
      rotation: [...object.transform.rotation],
      scale: [...object.transform.scale]
    },
    startX: x, startY: y, center, scale
  };
}

export function moveMeshObjectInView(objects, context, x, y, width, height) {
  if (!context || ![x, y, width, height, context.startX, context.startY, context.scale].every(Number.isFinite) ||
      width <= 0 || height <= 0 || context.scale <= 0) {
    throw new TypeError("Object movement coordinates are invalid.");
  }
  const object = objects.find(item => item.id === context.objectId);
  if (!object) throw new TypeError("The selected object no longer exists.");
  const aspect = height / width;
  const viewDelta = [
    (x - context.startX) * 2 / (width * context.scale * aspect),
    (context.startY - y) * 2 / (height * context.scale),
    0
  ];
  const worldDelta = context.camera ? inverseRotateRadians(
    viewDelta, [context.camera.rx || 0, context.camera.ry || 0, context.camera.rz || 0]
  ) : viewDelta;
  const position = context.transform.position.map((value, axis) => value + worldDelta[axis]);
  const transform = { ...context.transform, position };
  transformObjectVertex([0, 0, 0], transform);
  return objects.map(item => item === object ? { ...item, transform } : item);
}

export function setMeshVertex(objects, objectId, index, position) {
  const object = objects.find(item => item.id === objectId);
  if (!object || !Number.isSafeInteger(index) || index < 0 || index >= object.mesh.vertices.length ||
      !Array.isArray(position) || position.length < 3 || position.slice(0, 3).some(value => !Number.isFinite(value) || Math.abs(value) > 1000)) {
    throw new TypeError("Mesh vertex values must be finite and within ±1000 mm.");
  }
  const mesh = {
    vertices: object.mesh.vertices.map((vertex, vertexIndex) => vertexIndex === index ? position.slice(0, 3) : vertex),
    faces: object.mesh.faces
  };
  assertMesh(mesh);
  return objects.map(item => item === object ? { ...item, mesh } : item);
}

export function getMeshVertex(objects, objectId, index) {
  const object = objects.find(item => item.id === objectId);
  if (!object || !Number.isSafeInteger(index) || index < 0 || index >= object.mesh.vertices.length) return null;
  return [...object.mesh.vertices[index]];
}

export function subdivideMeshObject(objects, objectId, levels = 1) {
  const object = objects.find(item => item.id === objectId);
  if (!object || !Number.isSafeInteger(levels) || levels < 1 || levels > 3) {
    throw new TypeError("Select a mesh and choose one to three detail levels.");
  }
  assertMesh(object.mesh);
  let faces = [];
  for (const face of object.mesh.faces) {
    for (let index = 1; index < face.length - 1; index++) faces.push([face[0], face[index], face[index + 1]]);
  }
  let vertices = object.mesh.vertices.map(vertex => vertex.slice(0, 3));
  for (let level = 0; level < levels; level++) {
    if (faces.length * 4 > MAX_TRIANGLES) throw new TypeError("Adding this much surface detail exceeds the safe mesh limit.");
    const midpointCache = new Map();
    const midpoint = (a, b) => {
      const first = Math.min(a, b), second = Math.max(a, b);
      const key = first + ":" + second;
      if (midpointCache.has(key)) return midpointCache.get(key);
      if (vertices.length >= MAX_VERTICES) throw new TypeError("Adding surface detail exceeds the safe vertex limit.");
      const value = vertices.length;
      vertices.push(vertices[a].map((coordinate, axis) => (coordinate + vertices[b][axis]) / 2));
      midpointCache.set(key, value);
      return value;
    };
    const refined = [];
    for (const [a, b, c] of faces) {
      const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
      refined.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    }
    faces = refined;
  }
  const mesh = { vertices, faces };
  assertMesh(mesh);
  return objects.map(item => item === object ? { ...item, mesh } : item);
}

function barycentric2d(point, a, b, c) {
  const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  if (Math.abs(denominator) < 1e-12) return null;
  const first = ((b[1] - c[1]) * (point[0] - c[0]) + (c[0] - b[0]) * (point[1] - c[1])) / denominator;
  const second = ((c[1] - a[1]) * (point[0] - c[0]) + (a[0] - c[0]) * (point[1] - c[1])) / denominator;
  const third = 1 - first - second;
  return first >= -1e-8 && second >= -1e-8 && third >= -1e-8 ? [first, second, third] : null;
}

function cross(a, b, c) {
  const ab = b.map((value, axis) => value - a[axis]);
  const ac = c.map((value, axis) => value - a[axis]);
  return [
    ab[1] * ac[2] - ab[2] * ac[1],
    ab[2] * ac[0] - ab[0] * ac[2],
    ab[0] * ac[1] - ab[1] * ac[0]
  ];
}

export function pickMeshSurface(objects, objectId, camera, width, height, x, y) {
  if (![width, height, x, y].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new TypeError("Surface selection coordinates are invalid.");
  }
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("Select an object before editing its surface.");
  const { center, span, scale } = sceneProjection(objects, camera);
  const aspect = height / width;
  const point = [
    center[0] + (x / width * 2 - 1) / (scale * aspect),
    center[1] + (1 - y / height * 2) / scale
  ];
  const projected = object.mesh.vertices.map((_, index) => viewVertex(object, index, camera));
  let best = null;
  for (let faceIndex = 0; faceIndex < object.mesh.faces.length; faceIndex++) {
    const face = object.mesh.faces[faceIndex];
    for (let index = 1; index < face.length - 1; index++) {
      const indices = [face[0], face[index], face[index + 1]];
      const triangle = indices.map(vertexIndex => projected[vertexIndex]);
      const weights = barycentric2d(point, triangle[0], triangle[1], triangle[2]);
      if (!weights) continue;
      const viewPoint = [0, 1, 2].map(axis => triangle.reduce((sum, vertex, item) => sum + vertex[axis] * weights[item], 0));
      if (best && viewPoint[2] <= best.point[2]) continue;
      let normal = cross(...triangle);
      const length = Math.hypot(...normal);
      if (length <= 1e-12) continue;
      normal = normal.map(value => value / length);
      if (normal[2] < 0) normal = normal.map(value => -value);
      best = { faceIndex, triangleIndex: index - 1, triangleIndices: indices, weights, point: viewPoint, normal, span };
    }
  }
  return best;
}

export function pickMeshObject(objects, camera, width, height, x, y) {
  if (!Array.isArray(objects) || ![width, height, x, y].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new TypeError("Object selection coordinates are invalid.");
  }
  let best = null;
  for (let index = objects.length - 1; index >= 0; index--) {
    const object = objects[index];
    const hit = pickMeshSurface(objects, object.id, camera, width, height, x, y);
    if (!hit) continue;
    if (!best || hit.point[2] > best.hit.point[2] + 1e-9) best = { objectId: object.id, hit, order: index };
  }
  return best ? { objectId: best.objectId, ...best.hit } : null;
}

export function projectMeshTriangles(objects, objectId, camera, width, height, triangles) {
  if (![width, height].every(Number.isFinite) || width <= 0 || height <= 0 || !Array.isArray(triangles)) {
    throw new TypeError("Surface selection projection is invalid.");
  }
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("Select an object before projecting its surface.");
  const { center, scale } = sceneProjection(objects, camera);
  const aspect = height / width;
  const projected = object.mesh.vertices.map((_, index) => viewVertex(object, index, camera));
  return triangles.map(selection => {
    const { faceIndex, triangleIndex } = selection || {};
    if (!Number.isSafeInteger(faceIndex) || faceIndex < 0 || faceIndex >= object.mesh.faces.length ||
        !Number.isSafeInteger(triangleIndex) || triangleIndex < 0 ||
        triangleIndex >= object.mesh.faces[faceIndex].length - 2) {
      throw new TypeError("Selected surface triangle no longer exists.");
    }
    const face = object.mesh.faces[faceIndex];
    const indices = [face[0], face[triangleIndex + 1], face[triangleIndex + 2]];
    const points = indices.map(index => {
      const vertex = projected[index];
      return [
        ((vertex[0] - center[0]) * scale * aspect * 0.5 + 0.5) * width,
        (0.5 - (vertex[1] - center[1]) * scale * 0.5) * height
      ];
    });
    const depth = indices.reduce((sum, index) => sum + projected[index][2], 0) / 3;
    return { faceIndex, triangleIndex, points, depth };
  });
}

function meshVertexNeighbors(mesh) {
  const neighbors = mesh.vertices.map(() => new Set());
  for (const face of mesh.faces) {
    for (let index = 0; index < face.length; index++) {
      const current = face[index], previous = face[(index + face.length - 1) % face.length], next = face[(index + 1) % face.length];
      neighbors[current].add(previous);
      neighbors[current].add(next);
    }
  }
  return neighbors.map(items => [...items]);
}

function viewDirectionToLocal(direction, transform, camera) {
  const world = camera ? inverseRotateRadians(direction, [camera.rx || 0, camera.ry || 0, camera.rz || 0]) : direction;
  const unrotated = inverseRotateRadians(world, transform.rotation.map(value => value * Math.PI / 180));
  return unrotated.map((value, axis) => value / transform.scale[axis]);
}

export function createMeshBrushContext(objects, objectId, camera, width, height, x, y, radius, mode = "raise") {
  if (!Number.isFinite(radius) || radius <= 0 || radius > 200 || !["raise", "lower", "smooth"].includes(mode)) {
    throw new TypeError("Brush size or tool is invalid.");
  }
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("Select a mesh before using a surface brush.");
  const hit = pickMeshSurface(objects, objectId, camera, width, height, x, y);
  if (!hit) throw new TypeError("Click a visible mesh surface to start the brush.");
  const cameraCopy = camera ? { ...camera } : null;
  const radiusWorld = radius;
  const affected = [];
  for (let index = 0; index < object.mesh.vertices.length; index++) {
    const view = viewVertex(object, index, cameraCopy);
    const distance = Math.hypot(view[0] - hit.point[0], view[1] - hit.point[1], view[2] - hit.point[2]);
    if (distance > radiusWorld || view[2] < hit.point[2] - radiusWorld * 0.35) continue;
    const falloff = 1 - distance / radiusWorld;
    affected.push({ index, weight: falloff * falloff });
  }
  if (!affected.length) throw new TypeError("This surface has too few vertices. Add surface detail, then sculpt it.");
  return {
    objectId,
    mode,
    startY: y,
    hit,
    radiusWorld,
    worldUnitsPerPixel: hit.span * 2 / (1.65 * height),
    transform: {
      position: [...object.transform.position],
      rotation: [...object.transform.rotation],
      scale: [...object.transform.scale]
    },
    camera: cameraCopy,
    sourceVertices: object.mesh.vertices.map(vertex => vertex.slice(0, 3)),
    affected,
    neighbors: meshVertexNeighbors(object.mesh)
  };
}

export function applyMeshBrush(objects, context, y, strength = 1) {
  if (!context || !Number.isFinite(y) || !Number.isFinite(strength) || strength < 0.1 || strength > 5) {
    throw new TypeError("Brush movement or strength is invalid.");
  }
  const object = objects.find(item => item.id === context.objectId);
  if (!object || object.mesh.vertices.length !== context.sourceVertices.length) {
    throw new TypeError("The mesh changed while the brush was active.");
  }
  const deltaPixels = context.startY - y;
  const vertices = context.sourceVertices.map(vertex => vertex.slice());
  if (context.mode === "smooth") {
    const amount = Math.min(0.85, Math.abs(deltaPixels) * strength / 120);
    if (amount <= 0) return objects;
    for (const { index, weight } of context.affected) {
      const linked = context.neighbors[index];
      if (!linked?.length) continue;
      const average = [0, 1, 2].map(axis => linked.reduce((sum, neighbor) => sum + context.sourceVertices[neighbor][axis], 0) / linked.length);
      const influence = amount * weight;
      vertices[index] = context.sourceVertices[index].map((value, axis) => value + (average[axis] - value) * influence);
    }
  } else {
    const sign = context.mode === "lower" ? -1 : 1;
    const distance = deltaPixels * context.worldUnitsPerPixel * strength * sign;
    const direction = viewDirectionToLocal(context.hit.normal, context.transform, context.camera);
    for (const { index, weight } of context.affected) {
      vertices[index] = context.sourceVertices[index].map((value, axis) => value + direction[axis] * distance * weight);
    }
  }
  const mesh = { vertices, faces: object.mesh.faces };
  assertMesh(mesh);
  return objects.map(item => item === object ? { ...item, mesh } : item);
}

export function deleteMeshTriangles(objects, objectId, triangles) {
  const object = objects.find(item => item.id === objectId);
  if (!object || !Array.isArray(triangles) || triangles.length < 1 || triangles.length > MAX_TRIANGLES) {
    throw new TypeError("Select one or more surface triangles to remove.");
  }
  const selected = new Set();
  for (const selection of triangles) {
    const { faceIndex, triangleIndex } = selection || {};
    if (!Number.isSafeInteger(faceIndex) || faceIndex < 0 || faceIndex >= object.mesh.faces.length ||
        !Number.isSafeInteger(triangleIndex) || triangleIndex < 0 ||
        triangleIndex >= object.mesh.faces[faceIndex].length - 2) {
      throw new TypeError("A selected surface triangle no longer exists.");
    }
    selected.add(faceIndex + ":" + triangleIndex);
  }
  if (!selected.size) throw new TypeError("Select one or more surface triangles to remove.");
  const faces = [];
  for (let faceIndex = 0; faceIndex < object.mesh.faces.length; faceIndex++) {
    const face = object.mesh.faces[faceIndex];
    for (let triangleIndex = 0; triangleIndex < face.length - 2; triangleIndex++) {
      if (!selected.has(faceIndex + ":" + triangleIndex)) {
        faces.push([face[0], face[triangleIndex + 1], face[triangleIndex + 2]]);
      }
    }
  }
  if (faces.length < 4) throw new TypeError("Keep at least four triangles in an editable mesh.");
  const mesh = { vertices: object.mesh.vertices, faces };
  assertMesh(mesh);
  return objects.map(item => item === object ? { ...item, mesh } : item);
}

export function deleteMeshFace(objects, objectId, faceIndex, triangleIndex = 0) {
  return deleteMeshTriangles(objects, objectId, [{ faceIndex, triangleIndex }]);
}

export function extrudeMeshTriangles(objects, objectId, triangles, distanceMm) {
  const object = objects.find(item => item.id === objectId);
  if (!object || !Array.isArray(triangles) || triangles.length < 1 || triangles.length > MAX_TRIANGLES) {
    throw new TypeError("Select one or more surface triangles to extrude.");
  }
  if (!Number.isFinite(distanceMm) || distanceMm < 0.5 || distanceMm > 100) {
    throw new TypeError("Extrusion height must be between 0.5 and 100 mm.");
  }

  const selected = new Set();
  for (const selection of triangles) {
    const { faceIndex, triangleIndex } = selection || {};
    if (!Number.isSafeInteger(faceIndex) || faceIndex < 0 || faceIndex >= object.mesh.faces.length ||
        !Number.isSafeInteger(triangleIndex) || triangleIndex < 0 ||
        triangleIndex >= object.mesh.faces[faceIndex].length - 2) {
      throw new TypeError("A selected surface triangle no longer exists.");
    }
    selected.add(faceIndex + ":" + triangleIndex);
  }
  if (!selected.size) throw new TypeError("Select one or more surface triangles to extrude.");

  const sourceTriangles = [];
  const selectedTriangles = [];
  const vertexNormals = new Map();
  const edgeUses = new Map();
  for (let faceIndex = 0; faceIndex < object.mesh.faces.length; faceIndex++) {
    const face = object.mesh.faces[faceIndex];
    for (let triangleIndex = 0; triangleIndex < face.length - 2; triangleIndex++) {
      const indices = [face[0], face[triangleIndex + 1], face[triangleIndex + 2]];
      const isSelected = selected.has(faceIndex + ":" + triangleIndex);
      sourceTriangles.push({ indices, isSelected });
      if (!isSelected) continue;
      selectedTriangles.push(indices);

      const [a, b, c] = indices.map(index => transformObjectVertex(object.mesh.vertices[index], object.transform));
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const normal = [
        ab[1] * ac[2] - ab[2] * ac[1],
        ab[2] * ac[0] - ab[0] * ac[2],
        ab[0] * ac[1] - ab[1] * ac[0]
      ];
      if (Math.hypot(...normal) < 1e-10) throw new TypeError("The selected area contains a zero-area triangle.");
      for (const index of indices) {
        const sum = vertexNormals.get(index) || [0, 0, 0];
        for (let axis = 0; axis < 3; axis++) sum[axis] += normal[axis];
        vertexNormals.set(index, sum);
      }
      for (let edgeIndex = 0; edgeIndex < 3; edgeIndex++) {
        const start = indices[edgeIndex], end = indices[(edgeIndex + 1) % 3];
        const key = start < end ? start + ":" + end : end + ":" + start;
        const edge = edgeUses.get(key);
        if (edge) {
          edge.count++;
          if (edge.count > 2 || edge.start !== end || edge.end !== start) {
            throw new TypeError("The selected area has inconsistent or non-manifold triangle edges.");
          }
        } else edgeUses.set(key, { start, end, count: 1 });
      }
    }
  }
  if (!selectedTriangles.length) throw new TypeError("Select one or more surface triangles to extrude.");
  const boundary = [...edgeUses.values()].filter(edge => edge.count === 1);
  if (boundary.length < 3) throw new TypeError("Select an area with a boundary to extrude.");
  if (sourceTriangles.length + boundary.length * 2 > MAX_TRIANGLES) {
    throw new TypeError("Extruding this area exceeds the safe triangle limit.");
  }
  if (object.mesh.vertices.length + vertexNormals.size > MAX_VERTICES) {
    throw new TypeError("Extruding this area exceeds the safe vertex limit.");
  }

  const vertices = object.mesh.vertices.map(vertex => vertex.slice(0, 3));
  const lifted = new Map();
  const rotation = (object.transform?.rotation || [0, 0, 0]).map(value => value * Math.PI / 180);
  const scale = object.transform?.scale || [1, 1, 1];
  for (const [index, normalSum] of vertexNormals) {
    const magnitude = Math.hypot(...normalSum);
    if (magnitude < 1e-10) throw new TypeError("The selected area has no stable outward direction.");
    const worldNormal = normalSum.map(value => value / magnitude);
    const localDisplacement = inverseRotateRadians(worldNormal, rotation).map((value, axis) => value / scale[axis]);
    lifted.set(index, vertices.length);
    const liftedVertex = vertices[index].map((value, axis) => value + localDisplacement[axis] * distanceMm);
    if (liftedVertex.some(value => !Number.isFinite(value) || Math.abs(value) > 1000)) {
      throw new TypeError("The extruded surface would exceed the ±1000 mm editor limit.");
    }
    vertices.push(liftedVertex);
  }

  const faces = [];
  for (const triangle of sourceTriangles) {
    if (!triangle.isSelected) faces.push(triangle.indices);
  }
  for (const edge of boundary) {
    faces.push([edge.start, edge.end, lifted.get(edge.end), lifted.get(edge.start)]);
  }
  for (const triangle of selectedTriangles) faces.push(triangle.map(index => lifted.get(index)));
  const mesh = { vertices, faces };
  assertMesh(mesh);
  return objects.map(item => item === object ? { ...item, mesh } : item);
}

export function combineMeshObjects(objects, camera = null) {
  if (!Array.isArray(objects) || objects.length > MAX_OBJECTS) throw new TypeError("Scene object list is invalid.");
  const vertices = [];
  const faces = [];
  const faceColors = [];
  let triangles = 0;
  for (const object of objects) {
    assertMesh(object.mesh);
    if (vertices.length + object.mesh.vertices.length > MAX_VERTICES) throw new TypeError("Scene has too many vertices.");
    const transformed = object.mesh.vertices.map(vertex => transformObjectVertex(vertex, object.transform));
    if (camera) {
      const rotation = [camera.rx || 0, camera.ry || 0, camera.rz || 0];
      for (let index = 0; index < transformed.length; index++) transformed[index] = rotateRadians(transformed[index], rotation);
    }
    const offset = vertices.length;
    vertices.push(...transformed);
    for (const face of object.mesh.faces) {
      triangles += face.length - 2;
      if (triangles > MAX_TRIANGLES) throw new TypeError("Scene has too many triangles.");
      for (let index = 1; index < face.length - 1; index++) {
        faces.push([face[0] + offset, face[index] + offset, face[index + 1] + offset]);
        faceColors.push(object.material?.baseColorFactor?.slice(0, 3) || [0.3, 0.91, 0.83]);
      }
    }
  }
  return { vertices, faces, faceColors };
}

export function exportObjFromObjects(objects) {
  const lines = ["# Abshdy editable 3D scene", "# Units: mm (all exported vertices)"];
  let vertexOffset = 0;
  for (const object of objects) {
    assertMesh(object.mesh);
    lines.push("o " + object.name.replace(/\s+/g, "_"));
    for (const vertex of object.mesh.vertices) {
      lines.push("v " + transformObjectVertex(vertex, object.transform).map(value => value.toFixed(5)).join(" "));
    }
    for (const face of object.mesh.faces) lines.push("f " + face.map(index => index + vertexOffset + 1).join(" "));
    vertexOffset += object.mesh.vertices.length;
  }
  return lines.join("\n") + "\n";
}
