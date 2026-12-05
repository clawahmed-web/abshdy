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

