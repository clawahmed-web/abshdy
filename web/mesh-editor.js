const MAX_OBJECTS = 64;
const MAX_VERTICES = 250000;
const MAX_TRIANGLES = 250000;

function makeUvSphere() {
  const vertices = [[0, 10, 0]];
  const faces = [];
  const columns = 24;
  const rings = 12;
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
  const columns = 32;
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
      mesh.vertices.length < 4 || mesh.faces.length < 4 ||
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

export function createMeshObject(mesh, { id, name = "Object", kind = "mesh" } = {}) {
  if (typeof id !== "string" || !id || id.length > 100) throw new TypeError("A mesh object ID is required.");
  assertMesh(mesh);
  const safeName = String(name).replace(/[\r\n\u0000-\u001f]/g, " ").trim().slice(0, 60) || "Object";
  return {
    id,
    name: safeName,
    kind,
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
  return { center, span, scale: 1.65 / span };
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

export function combineMeshObjects(objects, camera = null) {
  if (!Array.isArray(objects) || objects.length > MAX_OBJECTS) throw new TypeError("Scene object list is invalid.");
  const vertices = [];
  const faces = [];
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
      }
    }
  }
  return { vertices, faces };
}

export function exportObjFromObjects(objects) {
  const lines = ["# Abshdy editable 3D scene"];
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
