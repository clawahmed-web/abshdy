import { validateClosedMesh } from "./photo-relief.js";

const MAX_OBJECTS = 64;
const MAX_VERTICES = 250000;
const MAX_TRIANGLES = 250000;
const MAX_CUT_BOUNDARY_VERTICES = 2048;
const MAX_CUT_TRIANGULATION_CHECKS = 4000000;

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

function normalizeMeshMaterial(material, faceCount = null) {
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
  let faceColors = null;
  if (material.faceColors !== null && material.faceColors !== undefined) {
    if (!Array.isArray(material.faceColors) || material.faceColors.length > MAX_TRIANGLES) {
      throw new TypeError("Mesh face colors are invalid or exceed the editor limit.");
    }
    if (faceCount === null || material.faceColors.length === faceCount) {
      faceColors = material.faceColors.map(color => {
        if (!Array.isArray(color) || color.length !== 3 || color.some(value => !Number.isFinite(value) || value < 0 || value > 1)) {
          throw new TypeError("Mesh face colors must contain three values from zero to one.");
        }
        return color.slice();
      });
    }
  }
  return {
    name: String(material.name || "").replace(/[\r\n\u0000-\u001f]/g, " ").slice(0, 60),
    baseColorFactor: color.slice(), metallicFactor, roughnessFactor, alphaMode, alphaCutoff,
    doubleSided: material.doubleSided === true, baseColorTexture, faceColors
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
    material: normalizeMeshMaterial(material, mesh.faces.length),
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

function triangulateConvexFace(mesh, face) {
  if (face.length === 3) return [face.slice()];
  const origin = mesh.vertices[face[0]];
  let normal = null;
  for (let first = 1; first < face.length - 1 && !normal; first++) {
    for (let second = first + 1; second < face.length; second++) {
      const a = mesh.vertices[face[first]].map((value, axis) => value - origin[axis]);
      const b = mesh.vertices[face[second]].map((value, axis) => value - origin[axis]);
      const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const length = Math.hypot(...cross);
      if (length > 1e-10) normal = cross.map(value => value / length);
    }
  }
  if (!normal) throw new TypeError("The cut only supports non-degenerate polygon faces.");
  let scale = 1;
  for (const index of face) {
    const point = mesh.vertices[index];
    for (const value of point) scale = Math.max(scale, Math.abs(value));
    const distance = point.reduce((sum, value, axis) => sum + (value - origin[axis]) * normal[axis], 0);
    if (Math.abs(distance) > scale * 1e-7) throw new TypeError("The cut only supports planar polygon faces; triangulate this mesh first.");
  }
  let orientation = 0;
  for (let index = 0; index < face.length; index++) {
    const previous = mesh.vertices[face[(index + face.length - 1) % face.length]];
    const current = mesh.vertices[face[index]];
    const next = mesh.vertices[face[(index + 1) % face.length]];
    const a = previous.map((value, axis) => value - current[axis]);
    const b = next.map((value, axis) => value - current[axis]);
    const turn = (a[1] * b[2] - a[2] * b[1]) * normal[0] +
      (a[2] * b[0] - a[0] * b[2]) * normal[1] +
      (a[0] * b[1] - a[1] * b[0]) * normal[2];
    if (Math.abs(turn) <= 1e-10) continue;
    const sign = Math.sign(turn);
    if (orientation && sign !== orientation) throw new TypeError("The cut only supports convex polygon faces; triangulate this mesh first.");
    orientation = sign;
  }
  if (!orientation) throw new TypeError("The cut only supports non-degenerate polygon faces.");
  return Array.from({ length: face.length - 2 }, (_, index) => [face[0], face[index + 1], face[index + 2]]);
}

function cutEdgeKey(first, second) {
  return first < second ? first + ":" + second : second + ":" + first;
}

function cross2d(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function pointInTriangleInclusive(point, a, b, c, epsilon) {
  const first = cross2d(a, b, point), second = cross2d(b, c, point), third = cross2d(c, a, point);
  return first >= -epsilon && second >= -epsilon && third >= -epsilon;
}

function triangulateCutLoop(points) {
  if (points.length > MAX_CUT_BOUNDARY_VERTICES) {
    throw new TypeError("The cut boundary has too many points; reduce mesh detail before splitting.");
  }
  const epsilon = Math.max(1e-12, Math.max(...points.flatMap(point => point.map(Math.abs))) ** 2 * 1e-12);
  let order = points.map((_, index) => index);
  let area = 0;
  for (let index = 0; index < order.length; index++) {
    const current = order[index], next = order[(index + 1) % order.length];
    area += points[current][0] * points[next][1] - points[next][0] * points[current][1];
  }
  area /= 2;
  if (Math.abs(area) <= epsilon) throw new TypeError("The cut boundary has zero area.");
  if (area < 0) order.reverse();
  const triangles = [];
  let guard = order.length * order.length;
  let checks = 0;
  while (order.length > 3 && guard-- > 0) {
    let ear = -1;
    for (let index = 0; index < order.length; index++) {
      const previous = order[(index + order.length - 1) % order.length];
      const current = order[index];
      const next = order[(index + 1) % order.length];
      if (cross2d(points[previous], points[current], points[next]) <= epsilon) continue;
      let containsVertex = false;
      for (const candidate of order) {
        if (++checks > MAX_CUT_TRIANGULATION_CHECKS) {
          throw new TypeError("The cut boundary is too complex to cap safely; reduce mesh detail before splitting.");
        }
        if (candidate === previous || candidate === current || candidate === next) continue;
        if (pointInTriangleInclusive(points[candidate], points[previous], points[current], points[next], epsilon)) {
          containsVertex = true;
          break;
        }
      }
      if (!containsVertex) { ear = index; triangles.push([previous, current, next]); break; }
    }
    if (ear < 0) throw new TypeError("The cut boundary is not a simple polygon that can be capped safely.");
    order.splice(ear, 1);
  }
  if (order.length !== 3 || cross2d(points[order[0]], points[order[1]], points[order[2]]) <= epsilon) {
    throw new TypeError("The cut boundary could not be capped safely.");
  }
  triangles.push(order.slice());
  return triangles;
}

function dot3(first, second) {
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
}

function normalizeCutNormal(normal) {
  if (!Array.isArray(normal) || normal.length !== 3 || !normal.every(Number.isFinite)) {
    throw new TypeError("Provide three finite values for the cut-plane normal.");
  }
  const length = Math.hypot(...normal);
  if (length < 1e-8) throw new TypeError("The cut-plane normal cannot be zero.");
  return normal.map(value => value / length);
}

function cutPlaneBasis(normal) {
  const reference = Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (first, second) => [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0]
  ];
  const first = cross(reference, normal);
  const length = Math.hypot(...first);
  const u = first.map(value => value / length);
  const v = cross(normal, u);
  return [u, v];
}

function cutLoopCoordinates(mesh, edgeKeys, basis) {
  return edgeKeys.map(key => {
    const index = mesh.vertexMap.get(key);
    if (!Number.isSafeInteger(index)) throw new TypeError("The cut boundary is incomplete.");
    return basis.map(direction => dot3(mesh.vertices[index], direction));
  });
}

function pointInPolygon2d(point, polygon, epsilon = 1e-9) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[previous], b = polygon[index];
    if (Math.abs(cross2d(a, b, point)) <= epsilon &&
        point[0] >= Math.min(a[0], b[0]) - epsilon && point[0] <= Math.max(a[0], b[0]) + epsilon &&
        point[1] >= Math.min(a[1], b[1]) - epsilon && point[1] <= Math.max(a[1], b[1]) + epsilon) return true;
    if ((a[1] > point[1]) !== (b[1] > point[1]) &&
        point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function cutSegmentsIntersect2d(a, b, c, d, epsilon = 1e-9) {
  const first = cross2d(a, b, c), second = cross2d(a, b, d);
  const third = cross2d(c, d, a), fourth = cross2d(c, d, b);
  const onSegment = (start, end, point) => point[0] >= Math.min(start[0], end[0]) - epsilon &&
    point[0] <= Math.max(start[0], end[0]) + epsilon && point[1] >= Math.min(start[1], end[1]) - epsilon &&
    point[1] <= Math.max(start[1], end[1]) + epsilon;
  if (Math.abs(first) <= epsilon && onSegment(a, b, c)) return true;
  if (Math.abs(second) <= epsilon && onSegment(a, b, d)) return true;
  if (Math.abs(third) <= epsilon && onSegment(c, d, a)) return true;
  if (Math.abs(fourth) <= epsilon && onSegment(c, d, b)) return true;
  return Math.sign(first) !== Math.sign(second) && Math.sign(third) !== Math.sign(fourth);
}

function buildCutLoops(segments) {
  const neighbors = new Map();
  const unused = new Set();
  for (const [first, second] of segments) {
    const firstSet = neighbors.get(first) || new Set();
    const secondSet = neighbors.get(second) || new Set();
    firstSet.add(second); secondSet.add(first);
    neighbors.set(first, firstSet); neighbors.set(second, secondSet);
    unused.add(first < second ? first + "|" + second : second + "|" + first);
  }
  if (!unused.size || [...neighbors.values()].some(items => items.size !== 2)) {
    throw new TypeError("The cut did not produce closed contours. Repair the mesh before splitting it.");
  }
  const loops = [];
  const edgeName = (first, second) => first < second ? first + "|" + second : second + "|" + first;
  while (unused.size) {
    const [start, next] = unused.values().next().value.split("|");
    const loop = [start, next];
    unused.delete(edgeName(start, next));
    let previous = start, current = next;
    for (let step = 0; current !== start && step <= neighbors.size; step++) {
      const following = [...neighbors.get(current)].find(item => item !== previous);
      if (!following || !unused.has(edgeName(current, following)) && following !== start) {
        throw new TypeError("The cut contour could not be traced safely.");
      }
      unused.delete(edgeName(current, following));
      previous = current; current = following;
      if (current !== start) loop.push(current);
    }
    if (current !== start || loop.length < 3) throw new TypeError("The cut produced an invalid boundary loop.");
    loops.push(loop);
  }
  if (loops.length > 32 || loops.reduce((sum, loop) => sum + loop.length, 0) > MAX_CUT_BOUNDARY_VERTICES) {
    throw new TypeError("The cut has too many separate contour points; reduce mesh detail before splitting.");
  }
  return loops;
}

function appendClippedTriangle(context, triangle, normal, offset, keepPositive, getIntersection, faceColor) {
  const polygon = [];
  for (let index = 0; index < triangle.length; index++) {
    const currentIndex = triangle[index];
    const previousIndex = triangle[(index + triangle.length - 1) % triangle.length];
    const current = { key: "v" + currentIndex, position: context.source.vertices[currentIndex] };
    const previous = { key: "v" + previousIndex, position: context.source.vertices[previousIndex] };
    const currentDistance = dot3(current.position, normal) - offset;
    const previousDistance = dot3(previous.position, normal) - offset;
    const currentInside = keepPositive ? currentDistance > 0 : currentDistance < 0;
    const previousInside = keepPositive ? previousDistance > 0 : previousDistance < 0;
    if (currentInside) {
      if (!previousInside) polygon.push(getIntersection(previousIndex, currentIndex));
      polygon.push(current);
    } else if (previousInside) {
      polygon.push(getIntersection(previousIndex, currentIndex));
    }
  }
  if (polygon.length < 3) return;
  const indices = polygon.map(vertex => {
    if (context.vertexMap.has(vertex.key)) return context.vertexMap.get(vertex.key);
    if (context.vertices.length >= MAX_VERTICES) throw new TypeError("Splitting exceeds the safe vertex limit.");
    const index = context.vertices.length;
    context.vertices.push(vertex.position.slice());
    context.vertexMap.set(vertex.key, index);
    return index;
  });
  for (let index = 1; index < indices.length - 1; index++) {
    context.faces.push([indices[0], indices[index], indices[index + 1]]);
    context.faceColors.push(faceColor.slice(0, 3));
  }
}

export function splitMeshObjectAtPlane(objects, objectId, {
  axis = "z", normal: normalInput, offset, gap = 3, negativeId, positiveId
} = {}) {
  const source = objects.find(object => object.id === objectId);
  if (!source) throw new TypeError("Select a mesh part before splitting it.");
  const baseMaterial = source.material || { baseColorFactor: [0.3, 0.91, 0.65, 1] };
  const axisIndex = { x: 0, y: 1, z: 2 }[axis];
  if (axisIndex === undefined && normalInput === undefined) throw new TypeError("Choose X, Y, or Z or enter a custom cut-plane normal.");
  const normal = normalizeCutNormal(normalInput ?? [0, 0, 0].map((_, index) => index === axisIndex ? 1 : 0));
  if (!Number.isFinite(offset) || !Number.isFinite(gap) || gap < 0 || gap > 50) {
    throw new TypeError("Choose a finite cut position and a gap between 0 and 50 mm.");
  }
  if (![negativeId, positiveId].every(value => typeof value === "string" && value.length > 0 && value.length <= 100) ||
      negativeId === positiveId || objects.some(object => object.id === negativeId || object.id === positiveId)) {
    throw new TypeError("The split parts need two new unique IDs.");
  }
  const { minimum, maximum } = getMeshPlaneBounds(source.mesh, normal);
  transformObjectVertex([0, 0, 0], source.transform);
  const epsilon = Math.max(1e-8, (maximum - minimum) * 1e-9);
  if (offset <= minimum + epsilon || offset >= maximum - epsilon) {
    throw new TypeError("Place the cut position strictly inside the part's local bounds.");
  }
  if (source.mesh.vertices.some(vertex => Math.abs(dot3(vertex, normal) - offset) <= epsilon)) {
    throw new TypeError("Move the cut position slightly so it does not pass through an existing vertex.");
  }

  const triangles = [];
  const triangleSourceFaces = [];
  source.mesh.faces.forEach((face, faceIndex) => {
    for (const triangle of triangulateConvexFace(source.mesh, face)) {
      triangles.push(triangle);
      triangleSourceFaces.push(faceIndex);
    }
  });
  const triangulatedSource = { vertices: source.mesh.vertices.map(vertex => vertex.slice(0, 3)), faces: triangles };
  const sourceCheck = validateClosedMesh(triangulatedSource);
  if (!sourceCheck.valid) throw new TypeError("Repair the source part before cutting: " + sourceCheck.errors.join(" "));
  const negative = { source: triangulatedSource, vertices: [], faces: [], faceColors: [], vertexMap: new Map() };
  const positive = { source: triangulatedSource, vertices: [], faces: [], faceColors: [], vertexMap: new Map() };
  const segments = [];
  const intersectionCache = new Map();
  const getIntersection = (first, second) => {
    const key = cutEdgeKey(first, second);
    if (intersectionCache.has(key)) return intersectionCache.get(key);
    const a = triangulatedSource.vertices[first], b = triangulatedSource.vertices[second];
    const amount = (offset - dot3(a, normal)) / (dot3(b, normal) - dot3(a, normal));
    const point = a.map((value, axis) => value + (b[axis] - value) * amount);
    const result = { key: "e" + key, position: point };
    intersectionCache.set(key, result);
    return result;
  };
  for (let triangleIndex = 0; triangleIndex < triangles.length; triangleIndex++) {
    const triangle = triangles[triangleIndex];
    const sourceFaceIndex = triangleSourceFaces[triangleIndex];
    const faceColor = baseMaterial.faceColors?.[sourceFaceIndex] || baseMaterial.baseColorFactor.slice(0, 3);
    const crossing = [];
    for (let index = 0; index < 3; index++) {
      const first = triangle[index], second = triangle[(index + 1) % 3];
      const a = dot3(triangulatedSource.vertices[first], normal) - offset;
      const b = dot3(triangulatedSource.vertices[second], normal) - offset;
      if (Math.sign(a) !== Math.sign(b)) crossing.push("e" + cutEdgeKey(first, second));
    }
    if (crossing.length === 2) segments.push(crossing);
    else if (crossing.length !== 0) throw new TypeError("The cut intersects an ambiguous triangle; move the cut position slightly.");
    appendClippedTriangle(negative, triangle, normal, offset, false, getIntersection, faceColor);
    appendClippedTriangle(positive, triangle, normal, offset, true, getIntersection, faceColor);
  }
  const loops = buildCutLoops(segments);
  const basis = cutPlaneBasis(normal);
  const loopCoordinates = loops.map(loop => cutLoopCoordinates(positive, loop, basis));
  for (let first = 0; first < loopCoordinates.length; first++) {
    for (let second = first + 1; second < loopCoordinates.length; second++) {
      if (pointInPolygon2d(loopCoordinates[first][0], loopCoordinates[second]) ||
          pointInPolygon2d(loopCoordinates[second][0], loopCoordinates[first])) {
        throw new TypeError("Cuts through hollow or nested cross-sections are not supported yet.");
      }
      const a = loopCoordinates[first], b = loopCoordinates[second];
      for (let firstEdge = 0; firstEdge < a.length; firstEdge++) {
        for (let secondEdge = 0; secondEdge < b.length; secondEdge++) {
          if (cutSegmentsIntersect2d(a[firstEdge], a[(firstEdge + 1) % a.length],
            b[secondEdge], b[(secondEdge + 1) % b.length])) {
            throw new TypeError("Overlapping cut contours are not supported; repair the source mesh first.");
          }
        }
      }
    }
  }
  for (let loopIndex = 0; loopIndex < loops.length; loopIndex++) {
    const loop = loops[loopIndex];
    const points = loopCoordinates[loopIndex];
    const trianglesOnCap = triangulateCutLoop(points);
    const negativeIndices = loop.map(key => negative.vertexMap.get(key));
    const positiveIndices = loop.map(key => positive.vertexMap.get(key));
    if (negativeIndices.some(index => !Number.isSafeInteger(index)) || positiveIndices.some(index => !Number.isSafeInteger(index))) {
      throw new TypeError("The cut did not create matching printable boundaries.");
    }
    for (const triangle of trianglesOnCap) {
      negative.faces.push(triangle.map(index => negativeIndices[index]));
      positive.faces.push(triangle.slice().reverse().map(index => positiveIndices[index]));
      negative.faceColors.push(baseMaterial.baseColorFactor.slice(0, 3));
      positive.faceColors.push(baseMaterial.baseColorFactor.slice(0, 3));
    }
  }
  const negativeMesh = { vertices: negative.vertices, faces: negative.faces };
  const positiveMesh = { vertices: positive.vertices, faces: positive.faces };
  for (const mesh of [negativeMesh, positiveMesh]) {
    assertMesh(mesh);
    const check = validateClosedMesh(mesh);
    if (!check.valid) throw new TypeError("The cut did not produce two closed printable parts: " + check.errors.join(" "));
  }

  const splitTransform = direction => {
    const local = normal.map(value => value * direction * gap / 2);
    const scaled = local.map((value, axis) => value * source.transform.scale[axis]);
    const rotation = source.transform.rotation.map(value => value * Math.PI / 180);
    const world = rotateRadians(scaled, rotation);
    const position = source.transform.position.map((value, axis) => value + world[axis]);
    const result = { position, rotation: [...source.transform.rotation], scale: [...source.transform.scale] };
    transformObjectVertex([0, 0, 0], result);
    return result;
  };
  const negativePart = createMeshObject(negativeMesh, {
    id: negativeId, name: (source.name + " · A").slice(0, 60), kind: source.kind,
    primitiveShape: null, material: { ...baseMaterial, faceColors: negative.faceColors }
  });
  negativePart.transform = splitTransform(-1);
  const positivePart = createMeshObject(positiveMesh, {
    id: positiveId, name: (source.name + " · B").slice(0, 60), kind: source.kind,
    primitiveShape: null, material: { ...baseMaterial, faceColors: positive.faceColors }
  });
  positivePart.transform = splitTransform(1);
  let result = objects.filter(object => object !== source);
  result = appendMeshObject(result, negativePart);
  result = appendMeshObject(result, positivePart);
  return { objects: result, negativeId, positiveId, cutAxis: axisIndex === undefined ? "custom" : axis, cutNormal: normal, cutOffset: offset };
}

function safeInteriorPlaneOffset(mesh, normal, target, minimum, maximum) {
  const projections = mesh.vertices.map(vertex => dot3(vertex, normal)).sort((a, b) => a - b);
  const unique = projections.filter((value, index) => index === 0 || Math.abs(value - projections[index - 1]) > 1e-8);
  const epsilon = Math.max(1e-7, (maximum - minimum) * 1e-7);
  if (unique.every(value => Math.abs(value - target) > epsilon)) return target;
  let best = null;
  for (let index = 0; index < unique.length - 1; index++) {
    const lower = Math.max(unique[index] + epsilon, minimum + epsilon);
    const upper = Math.min(unique[index + 1] - epsilon, maximum - epsilon);
    if (upper <= lower) continue;
    const offset = (lower + upper) / 2;
    const candidate = { offset, distance: Math.abs(offset - target), width: upper - lower };
    if (!best || candidate.distance < best.distance || candidate.distance === best.distance && candidate.width > best.width) best = candidate;
  }
  if (!best) throw new TypeError("There is no safe interior position for all requested printable pieces.");
  return best.offset;
}

export function splitMeshObjectIntoEqualParts(objects, objectId, {
  axis = "z", normal: normalInput, parts = 2, gap = 3, firstOffset, createId
} = {}) {
  const source = objects.find(object => object.id === objectId);
  if (!source) throw new TypeError("Select a mesh part before splitting it.");
  if (!Number.isInteger(parts) || parts < 2 || parts > 12) {
    throw new TypeError("Choose between 2 and 12 printable pieces.");
  }
  if (typeof createId !== "function") throw new TypeError("A local ID generator is required for the new pieces.");
  if (objects.length - 1 + parts > MAX_OBJECTS) throw new TypeError("The scene would exceed the safe part limit.");
  const axisIndex = { x: 0, y: 1, z: 2 }[axis];
  if (axisIndex === undefined && normalInput === undefined) throw new TypeError("Choose X, Y, or Z or enter a custom cut-plane normal.");
  const normal = normalizeCutNormal(normalInput ?? [0, 0, 0].map((_, index) => index === axisIndex ? 1 : 0));
  let resultObjects = objects;
  let activeId = objectId;
  const partIds = [];
  const cutOffsets = [];
  for (let cutIndex = 1; cutIndex < parts; cutIndex++) {
    const active = resultObjects.find(object => object.id === activeId);
    if (!active) throw new TypeError("A printable piece disappeared during the split.");
    const { minimum, maximum } = getMeshPlaneBounds(active.mesh, normal);
    const remainingParts = parts - cutIndex + 1;
    const target = minimum + (maximum - minimum) / remainingParts;
    const offset = cutIndex === 1 && firstOffset !== undefined ? firstOffset : safeInteriorPlaneOffset(active.mesh, normal, target, minimum, maximum);
    const negativeId = createId(), positiveId = createId();
    const split = splitMeshObjectAtPlane(resultObjects, activeId, {
      axis, normal, offset, gap, negativeId, positiveId
    });
    resultObjects = split.objects;
    cutOffsets.push(offset);
    partIds.push(negativeId);
    activeId = positiveId;
  }
  partIds.push(activeId);
  resultObjects = resultObjects.map(object => {
    const index = partIds.indexOf(object.id);
    return index < 0 ? object : { ...object, name: (source.name + " · " + (index + 1)).slice(0, 60) };
  });
  return { objects: resultObjects, partIds, cutNormal: normal, cutOffsets };
}

export function getMeshAxisBounds(mesh, axis) {
  const axisIndex = { x: 0, y: 1, z: 2 }[axis];
  if (axisIndex === undefined) throw new TypeError("Choose X, Y, or Z as the mesh axis.");
  assertMesh(mesh);
  let minimum = Infinity;
  let maximum = -Infinity;
  for (const vertex of mesh.vertices) {
    minimum = Math.min(minimum, vertex[axisIndex]);
    maximum = Math.max(maximum, vertex[axisIndex]);
  }
  return { minimum, maximum };
}

export function getMeshPlaneBounds(mesh, normalInput) {
  const normal = normalizeCutNormal(normalInput);
  if (!mesh || !Array.isArray(mesh.vertices) || !mesh.vertices.length) {
    throw new TypeError("A mesh with vertices is required to measure the cut plane.");
  }
  let minimum = Infinity, maximum = -Infinity;
  for (const vertex of mesh.vertices) {
    const projection = dot3(vertex, normal);
    minimum = Math.min(minimum, projection);
    maximum = Math.max(maximum, projection);
  }
  return { minimum, maximum };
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

export function getMeshObjectWorldAxisPlane(object, axisIndex) {
  if (![0, 1, 2].includes(axisIndex)) throw new TypeError("Choose a world-space axis.");
  const originCoordinate = transformObjectVertex([0, 0, 0], object.transform)[axisIndex];
  const linearTransform = { ...object.transform, position: [0, 0, 0] };
  // The world coordinate is the dot product of this row with a local vertex, plus translation.
  const row = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(vertex => transformObjectVertex(vertex, linearTransform)[axisIndex]);
  const worldUnitsPerLocalUnit = Math.hypot(...row);
  return { normal: row.map(value => value / worldUnitsPerLocalUnit), worldUnitsPerLocalUnit, originCoordinate };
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

function rotationMatrix(rotationDegrees) {
  const rotation = rotationDegrees.map(value => value * Math.PI / 180);
  const columns = [
    rotateRadians([1, 0, 0], rotation),
    rotateRadians([0, 1, 0], rotation),
    rotateRadians([0, 0, 1], rotation)
  ];
  return [0, 1, 2].map(row => columns.map(column => column[row]));
}

function multiplyMatrix3(left, right) {
  return [0, 1, 2].map(row => [0, 1, 2].map(column =>
    left[row][0] * right[0][column] + left[row][1] * right[1][column] + left[row][2] * right[2][column]
  ));
}

function multiplyMatrixVector3(matrix, vector) {
  return matrix.map(row => row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2]);
}

function eulerRotationFromMatrix(matrix) {
  const y = Math.asin(Math.max(-1, Math.min(1, -matrix[2][0])));
  const cosineY = Math.cos(y);
  let x, z;
  if (Math.abs(cosineY) > 1e-8) {
    x = Math.atan2(matrix[2][1], matrix[2][2]);
    z = Math.atan2(matrix[1][0], matrix[0][0]);
  } else {
    x = Math.atan2(-matrix[1][2], matrix[1][1]);
    z = 0;
  }
  const normalizeDegrees = value => {
    const normalized = ((value * 180 / Math.PI + 180) % 360 + 360) % 360 - 180;
    return Math.abs(normalized) < 1e-10 ? 0 : normalized;
  };
  return [x, y, z].map(normalizeDegrees);
}

export function applyMeshObjectAxisPermutation(objects, objectId, sourceAxes) {
  if (!Array.isArray(objects) || typeof objectId !== "string") {
    throw new TypeError("Choose a mesh part before applying an orientation.");
  }
  const source = objects.find(object => object.id === objectId);
  if (!source) throw new TypeError("The selected mesh part is no longer in the scene.");
  const axes = ["X", "Y", "Z"];
  if (!Array.isArray(sourceAxes) || sourceAxes.length !== 3 ||
      sourceAxes.some(axis => !axes.includes(axis)) || new Set(sourceAxes).size !== 3) {
    throw new TypeError("Choose each of the X, Y, and Z source axes exactly once.");
  }

  const sourceIndices = sourceAxes.map(axis => axes.indexOf(axis));
  let inversions = 0;
  for (let first = 0; first < 3; first++) {
    for (let second = first + 1; second < 3; second++) {
      if (sourceIndices[first] > sourceIndices[second]) inversions++;
    }
  }
  const signs = [inversions % 2 ? -1 : 1, 1, 1];
  const worldPermutation = [0, 1, 2].map(axis => {
    const row = [0, 0, 0];
    row[sourceIndices[axis]] = signs[axis];
    return row;
  });
  const currentRotation = rotationMatrix(source.transform.rotation);
  const nextRotation = multiplyMatrix3(worldPermutation, currentRotation);
  const bounds = getMeshBounds(source.mesh);
  const scaledCenter = bounds.center.map((value, axis) => value * source.transform.scale[axis]);
  const oldWorldCenter = multiplyMatrixVector3(currentRotation, scaledCenter)
    .map((value, axis) => value + source.transform.position[axis]);
  const newPosition = multiplyMatrixVector3(nextRotation, scaledCenter)
    .map((value, axis) => oldWorldCenter[axis] - value);
  const transform = {
    position: newPosition,
    rotation: eulerRotationFromMatrix(nextRotation),
    scale: [...source.transform.scale]
  };
  transformObjectVertex(bounds.center, transform);
  const oriented = { ...source, transform };
  return objects.map(object => object === source ? oriented : object);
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

export function setMeshObjectColor(objects, objectId, hexColor, { uniform = false } = {}) {
  if (typeof hexColor !== "string" || !/^#[0-9a-f]{6}$/i.test(hexColor)) {
    throw new TypeError("Choose a six-digit HTML color for this part.");
  }
  const source = objects.find(object => object.id === objectId);
  if (!source) throw new TypeError("Select a mesh part before changing its color.");
  const previous = normalizeMeshMaterial(source.material || { baseColorFactor: [0.3, 0.91, 0.83, 1] });
  const color = [1, 3, 5].map(start => parseInt(hexColor.slice(start, start + 2), 16) / 255);
  const material = normalizeMeshMaterial({
    ...previous,
    baseColorFactor: [...color, previous.baseColorFactor[3]],
    faceColors: uniform ? null : previous.faceColors
  });
  return objects.map(object => object === source ? { ...object, material } : object);
}

export function setMeshFaceColors(objects, objectId, faceIndexes, hexColor) {
  if (typeof hexColor !== "string" || !/^#[0-9a-f]{6}$/i.test(hexColor)) {
    throw new TypeError("Choose a six-digit HTML color for the selected surface.");
  }
  const source = objects.find(object => object.id === objectId);
  if (!source) throw new TypeError("Select a mesh part before coloring its surface.");
  if (!Array.isArray(faceIndexes) || !faceIndexes.length || faceIndexes.length > MAX_TRIANGLES ||
      faceIndexes.some(index => !Number.isSafeInteger(index) || index < 0 || index >= source.mesh.faces.length)) {
    throw new TypeError("Select one or more valid mesh faces to color.");
  }
  const previous = normalizeMeshMaterial(source.material || { baseColorFactor: [0.3, 0.91, 0.83, 1] }, source.mesh.faces.length);
  const baseColor = previous.baseColorFactor.slice(0, 3);
  const faceColors = previous.faceColors ? previous.faceColors.map(color => color.slice()) :
    source.mesh.faces.map(() => baseColor.slice());
  const color = [1, 3, 5].map(start => parseInt(hexColor.slice(start, start + 2), 16) / 255);
  for (const index of new Set(faceIndexes)) faceColors[index] = color.slice();
  const material = normalizeMeshMaterial({ ...previous, faceColors }, source.mesh.faces.length);
  return objects.map(object => object === source ? { ...object, material } : object);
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
  const faces = [], faceColors = [];
  const baseMaterial = object.material || { baseColorFactor: [0.3, 0.91, 0.83, 1] };
  const sourceColors = Array.isArray(baseMaterial.faceColors) && baseMaterial.faceColors.length === object.mesh.faces.length ?
    baseMaterial.faceColors : null;
  const baseColor = baseMaterial.baseColorFactor?.slice(0, 3) || [0.3, 0.91, 0.83];
  for (let faceIndex = 0; faceIndex < object.mesh.faces.length; faceIndex++) {
    const face = object.mesh.faces[faceIndex];
    const faceColor = sourceColors?.[faceIndex] || baseColor;
    for (let triangleIndex = 0; triangleIndex < face.length - 2; triangleIndex++) {
      if (!selected.has(faceIndex + ":" + triangleIndex)) {
        faces.push([face[0], face[triangleIndex + 1], face[triangleIndex + 2]]);
        faceColors.push(faceColor.slice(0, 3));
      }
    }
  }
  if (faces.length < 4) throw new TypeError("Keep at least four triangles in an editable mesh.");
  const mesh = { vertices: object.mesh.vertices, faces };
  assertMesh(mesh);
  return objects.map(item => item === object ? {
    ...item, mesh, material: { ...baseMaterial, faceColors }
  } : item);
}

export function deleteMeshFace(objects, objectId, faceIndex, triangleIndex = 0) {
  return deleteMeshTriangles(objects, objectId, [{ faceIndex, triangleIndex }]);
}

export function repairMeshHoles(objects, objectId) {
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("Select a mesh part to repair.");
  assertMesh(object.mesh);
  const edgeUses = new Map();
  for (const face of object.mesh.faces) for (let index = 0; index < face.length; index++) {
    const first = face[index], second = face[(index + 1) % face.length];
    const key = first < second ? first + ":" + second : second + ":" + first;
    const entry = edgeUses.get(key) || { count: 0, balance: 0, first, second };
    entry.count++;
    entry.balance += first < second ? 1 : -1;
    edgeUses.set(key, entry);
  }
  const boundary = [...edgeUses.values()].filter(edge => edge.count === 1);
  if (!boundary.length) throw new TypeError("The selected mesh has no open boundaries to repair.");
  if ([...edgeUses.values()].some(edge => edge.count > 2 || (edge.count === 2 && edge.balance !== 0))) {
    throw new TypeError("The mesh has a non-manifold edge; repair its topology before capping holes.");
  }
  const outgoing = new Map(), incoming = new Map();
  for (const edge of boundary) {
    if (outgoing.has(edge.first) || incoming.has(edge.second)) {
      throw new TypeError("The hole boundary branches and cannot be capped safely.");
    }
    outgoing.set(edge.first, edge.second);
    incoming.set(edge.second, edge.first);
  }
  const boundaryVertices = new Set([...outgoing.keys(), ...incoming.keys()]);
  if ([...boundaryVertices].some(index => !outgoing.has(index) || !incoming.has(index))) {
    throw new TypeError("The hole boundary is incomplete and cannot be capped safely.");
  }
  const unused = new Set(outgoing.keys()), loops = [];
  while (unused.size) {
    const start = unused.values().next().value;
    const loop = [start];
    let current = start;
    for (let step = 0; step <= boundary.length; step++) {
      const next = outgoing.get(current);
      if (!Number.isSafeInteger(next)) throw new TypeError("The hole boundary is incomplete and cannot be capped safely.");
      unused.delete(current);
      if (next === start) break;
      if (!unused.has(next)) throw new TypeError("The hole boundary loops over itself.");
      loop.push(next);
      current = next;
    }
    if (loop.length < 3 || outgoing.get(current) !== start) {
      throw new TypeError("The mesh has an invalid hole boundary.");
    }
    loops.push(loop);
    if (loops.length > 32 || loops.reduce((sum, item) => sum + item.length, 0) > MAX_CUT_BOUNDARY_VERTICES) {
      throw new TypeError("The mesh has too many hole boundary points to repair safely.");
    }
  }

  const baseMaterial = object.material || { baseColorFactor: [0.3, 0.91, 0.83, 1] };
  const baseColor = baseMaterial.baseColorFactor?.slice(0, 3) || [0.3, 0.91, 0.83];
  const sourceColors = Array.isArray(baseMaterial.faceColors) && baseMaterial.faceColors.length === object.mesh.faces.length ?
    baseMaterial.faceColors : object.mesh.faces.map(() => baseColor);
  const faces = object.mesh.faces.map(face => face.slice());
  const faceColors = sourceColors.map(color => color.slice(0, 3));
  const projectedLoops = [];
  for (const loop of loops) {
    const points = loop.map(index => object.mesh.vertices[index]);
    const normalRaw = [0, 0, 0];
    for (let index = 0; index < points.length; index++) {
      const first = points[index], second = points[(index + 1) % points.length];
      normalRaw[0] += (first[1] - second[1]) * (first[2] + second[2]);
      normalRaw[1] += (first[2] - second[2]) * (first[0] + second[0]);
      normalRaw[2] += (first[0] - second[0]) * (first[1] + second[1]);
    }
    const length = Math.hypot(...normalRaw);
    if (length < 1e-10) throw new TypeError("The hole boundary has zero area.");
    const normal = normalRaw.map(value => value / length), origin = points[0];
    const scale = Math.max(1, ...points.flatMap(point => point.map(Math.abs)));
    const planarityTolerance = Math.max(1e-6, scale * 1e-6);
    if (points.some(point => Math.abs(booleanDot(normal, booleanSubtract(point, origin))) > planarityTolerance)) {
      throw new TypeError("Only flat hole boundaries can be capped safely; reshape or split this area first.");
    }
    const basis = cutPlaneBasis(normal);
    const projected = points.map(point => basis.map(direction => booleanDot(point, direction)));
    for (let first = 0; first < projected.length; first++) for (let second = first + 1; second < projected.length; second++) {
      if ((first + 1) % projected.length === second || first === (second + 1) % projected.length) continue;
      if (cutSegmentsIntersect2d(projected[first], projected[(first + 1) % projected.length],
        projected[second], projected[(second + 1) % projected.length])) {
        throw new TypeError("The hole boundary crosses itself and cannot be capped safely.");
      }
    }
    projectedLoops.push({ normal, origin, basis });
    for (const triangle of triangulateCutLoop(projected)) {
      faces.push(triangle.slice().reverse().map(index => loop[index]));
      faceColors.push(baseColor.slice(0, 3));
    }
  }
  for (let first = 0; first < projectedLoops.length; first++) {
    for (let second = first + 1; second < projectedLoops.length; second++) {
      const a = projectedLoops[first], b = projectedLoops[second];
      if (Math.abs(Math.abs(booleanDot(a.normal, b.normal)) - 1) > 1e-6 ||
          Math.abs(booleanDot(a.normal, booleanSubtract(b.origin, a.origin))) > 1e-5) continue;
      const project = loop => loop.map(index => a.basis.map(direction => booleanDot(object.mesh.vertices[index], direction)));
      const projectedA = project(loops[first]), projectedB = project(loops[second]);
      if (pointInPolygon2d(projectedA[0], projectedB) || pointInPolygon2d(projectedB[0], projectedA)) {
        throw new TypeError("Nested hole boundaries are not supported yet.");
      }
      for (let aIndex = 0; aIndex < projectedA.length; aIndex++) for (let bIndex = 0; bIndex < projectedB.length; bIndex++) {
        if (cutSegmentsIntersect2d(projectedA[aIndex], projectedA[(aIndex + 1) % projectedA.length],
          projectedB[bIndex], projectedB[(bIndex + 1) % projectedB.length])) {
          throw new TypeError("Overlapping hole boundaries cannot be capped safely.");
        }
      }
    }
  }

  const mesh = { vertices: object.mesh.vertices.map(vertex => vertex.slice()), faces };
  assertMesh(mesh);
  const check = validateClosedMesh(mesh);
  if (!check.valid) throw new TypeError("Hole repair did not produce a closed mesh: " + check.errors.join(" "));
  const material = { ...baseMaterial, faceColors };
  return objects.map(item => item === object ? { ...item, mesh, material } : item);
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
    const partFaceColors = Array.isArray(object.material?.faceColors) &&
      object.material.faceColors.length === object.mesh.faces.length ? object.material.faceColors : null;
    const baseColor = object.material?.baseColorFactor?.slice(0, 3) || [0.3, 0.91, 0.83];
    for (let faceIndex = 0; faceIndex < object.mesh.faces.length; faceIndex++) {
      const face = object.mesh.faces[faceIndex];
      const faceColor = partFaceColors?.[faceIndex] || baseColor;
      triangles += face.length - 2;
      if (triangles > MAX_TRIANGLES) throw new TypeError("Scene has too many triangles.");
      for (let index = 1; index < face.length - 1; index++) {
        faces.push([face[0] + offset, face[index] + offset, face[index + 1] + offset]);
        faceColors.push(faceColor);
      }
    }
  }
  return { vertices, faces, faceColors };
}

const BOOLEAN_EPSILON = 1e-5;
const MAX_BOOLEAN_INPUT_TRIANGLES = 10000;
const MAX_BOOLEAN_OUTPUT_POLYGONS = 30000;
const MAX_BOOLEAN_SPLITS = 100000;
const MAX_BOOLEAN_DEPTH = 512;

function booleanSubtract(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function booleanDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function booleanCross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function createBooleanPolygon(vertices, color, preserveCollinear = false) {
  const clean = [];
  for (const vertex of vertices) {
    const previous = clean.at(-1);
    if (!previous || Math.hypot(...booleanSubtract(vertex, previous)) > BOOLEAN_EPSILON * 0.1) clean.push(vertex.slice());
  }
  if (clean.length > 2 && Math.hypot(...booleanSubtract(clean[0], clean.at(-1))) <= BOOLEAN_EPSILON * 0.1) clean.pop();
  if (clean.length < 3) return null;
  let removedCollinear = !preserveCollinear;
  while (removedCollinear && clean.length > 3) {
    removedCollinear = false;
    for (let index = 0; index < clean.length; index++) {
      const previous = clean[(index + clean.length - 1) % clean.length];
      const current = clean[index];
      const next = clean[(index + 1) % clean.length];
      const first = booleanSubtract(current, previous), second = booleanSubtract(next, current);
      const cross = booleanCross(first, second);
      if (Math.hypot(...cross) <= 1e-10 && booleanDot(first, second) >= -1e-10) {
        clean.splice(index, 1);
        removedCollinear = true;
        break;
      }
    }
  }
  let normal = null;
  for (let first = 1; first < clean.length - 1 && !normal; first++) {
    for (let second = first + 1; second < clean.length; second++) {
      const candidate = booleanCross(booleanSubtract(clean[first], clean[0]), booleanSubtract(clean[second], clean[0]));
      const magnitude = Math.hypot(...candidate);
      if (magnitude > 1e-10) { normal = candidate.map(value => value / magnitude); break; }
    }
  }
  if (!normal) return null;
  return { vertices: clean, color: color.slice(0, 3), plane: { normal, w: booleanDot(normal, clean[0]) } };
}

function flipBooleanPolygon(polygon) {
  polygon.vertices.reverse();
  polygon.plane.normal = polygon.plane.normal.map(value => -value);
  polygon.plane.w = -polygon.plane.w;
  return polygon;
}

function chooseBooleanPlane(polygons) {
  if (polygons.length < 16) return polygons[0].plane;
  const candidates = new Map();
  const sampleCount = Math.min(9, polygons.length);
  for (let sample = 0; sample < sampleCount; sample++) {
    const plane = polygons[Math.floor(sample * (polygons.length - 1) / Math.max(1, sampleCount - 1))].plane;
    candidates.set(plane.normal.map(value => Math.round(value * 1e6)).join(",") + ":" + Math.round(plane.w * 1e6), plane);
  }
  for (let axis = 0; axis < 3; axis++) {
    const coordinates = polygons.map(polygon => polygon.vertices.reduce((sum, vertex) => sum + vertex[axis], 0) / polygon.vertices.length)
      .sort((first, second) => first - second);
    const plane = { normal: [0, 0, 0], w: coordinates[Math.floor(coordinates.length / 2)] };
    plane.normal[axis] = 1;
    candidates.set("axis-" + axis, plane);
  }
  let bestPlane = polygons[0].plane;
  let bestScore = Infinity;
  for (const plane of candidates.values()) {
    let front = 0, back = 0, spanning = 0;
    for (const polygon of polygons) {
      let hasFront = false, hasBack = false;
      for (const vertex of polygon.vertices) {
        const distance = booleanDot(plane.normal, vertex) - plane.w;
        hasFront ||= distance > BOOLEAN_EPSILON;
        hasBack ||= distance < -BOOLEAN_EPSILON;
        if (hasFront && hasBack) break;
      }
      if (hasFront && hasBack) spanning++;
      else if (hasFront) front++;
      else if (hasBack) back++;
    }
    const score = spanning * 4 + Math.abs(front - back);
    if (score < bestScore) { bestScore = score; bestPlane = plane; }
  }
  return bestPlane;
}

function splitBooleanPolygon(plane, polygon, coplanarFront, coplanarBack, front, back, budget) {
  const COPLANAR = 0, FRONT = 1, BACK = 2, SPANNING = 3;
  let polygonType = COPLANAR;
  const types = polygon.vertices.map(vertex => {
    const distance = booleanDot(plane.normal, vertex) - plane.w;
    const type = distance < -BOOLEAN_EPSILON ? BACK : distance > BOOLEAN_EPSILON ? FRONT : COPLANAR;
    polygonType |= type;
    return { type, distance };
  });
  if (polygonType === COPLANAR) {
    (booleanDot(plane.normal, polygon.plane.normal) >= 0 ? coplanarFront : coplanarBack).push(polygon);
    return;
  }
  if (polygonType === FRONT) { front.push(polygon); return; }
  if (polygonType === BACK) { back.push(polygon); return; }
  budget.splits++;
  if (budget.splits > MAX_BOOLEAN_SPLITS) throw new TypeError("The solid operation exceeded its safe intersection limit.");
  const frontVertices = [], backVertices = [];
  for (let index = 0; index < polygon.vertices.length; index++) {
    const next = (index + 1) % polygon.vertices.length;
    const currentVertex = polygon.vertices[index], nextVertex = polygon.vertices[next];
    const currentType = types[index].type, nextType = types[next].type;
    if (currentType !== BACK) frontVertices.push(currentVertex);
    if (currentType !== FRONT) backVertices.push(currentVertex);
    if ((currentType | nextType) === SPANNING) {
      const direction = booleanSubtract(nextVertex, currentVertex);
      const amount = (plane.w - booleanDot(plane.normal, currentVertex)) / booleanDot(plane.normal, direction);
      const point = currentVertex.map((value, axis) => value + direction[axis] * amount);
      frontVertices.push(point);
      backVertices.push(point);
    }
  }
  const first = createBooleanPolygon(frontVertices, polygon.color);
  const second = createBooleanPolygon(backVertices, polygon.color);
  if (first) front.push(first);
  if (second) back.push(second);
}

class BooleanBspNode {
  constructor(budget) { this.plane = null; this.polygons = []; this.front = null; this.back = null; this.budget = budget; }
  invert(depth = 0) {
    if (depth > MAX_BOOLEAN_DEPTH) throw new TypeError("The solid operation tree is too deep to process safely.");
    this.polygons = this.polygons.map(flipBooleanPolygon);
    if (this.plane) this.plane = { normal: this.plane.normal.map(value => -value), w: -this.plane.w };
    if (this.front) this.front.invert(depth + 1);
    if (this.back) this.back.invert(depth + 1);
    [this.front, this.back] = [this.back, this.front];
  }
  clipPolygons(polygons, depth = 0) {
    if (depth > MAX_BOOLEAN_DEPTH) throw new TypeError("The solid operation tree is too deep to process safely.");
    if (!this.plane) return polygons;
    let front = [], back = [];
    for (const polygon of polygons) splitBooleanPolygon(this.plane, polygon, front, back, front, back, this.budget);
    if (this.front) front = this.front.clipPolygons(front, depth + 1);
    if (this.back) back = this.back.clipPolygons(back, depth + 1);
    else back = [];
    if (front.length + back.length > MAX_BOOLEAN_OUTPUT_POLYGONS) throw new TypeError("The solid operation produced too many surface polygons.");
    return front.concat(back);
  }
  clipTo(node, depth = 0) {
    if (depth > MAX_BOOLEAN_DEPTH) throw new TypeError("The solid operation tree is too deep to process safely.");
    this.polygons = node.clipPolygons(this.polygons, depth + 1);
    if (this.front) this.front.clipTo(node, depth + 1);
    if (this.back) this.back.clipTo(node, depth + 1);
  }
  allPolygons(depth = 0) {
    if (depth > MAX_BOOLEAN_DEPTH) throw new TypeError("The solid operation tree is too deep to process safely.");
    let result = this.polygons.slice();
    if (this.front) result = result.concat(this.front.allPolygons(depth + 1));
    if (this.back) result = result.concat(this.back.allPolygons(depth + 1));
    if (result.length > MAX_BOOLEAN_OUTPUT_POLYGONS) throw new TypeError("The solid operation produced too many surface polygons.");
    return result;
  }
  build(polygons, depth = 0) {
    if (!polygons.length) return;
    if (depth > MAX_BOOLEAN_DEPTH) throw new TypeError("The solid operation tree is too deep to process safely.");
    if (!this.plane) {
      const selected = chooseBooleanPlane(polygons);
      this.plane = { normal: selected.normal.slice(), w: selected.w };
    }
    const front = [], back = [];
    for (const polygon of polygons) splitBooleanPolygon(this.plane, polygon, this.polygons, this.polygons, front, back, this.budget);
    if (front.length) {
      if (!this.front) this.front = new BooleanBspNode(this.budget);
      this.front.build(front, depth + 1);
    }
    if (back.length) {
      if (!this.back) this.back = new BooleanBspNode(this.budget);
      this.back.build(back, depth + 1);
    }
  }
}

function meshBooleanPolygons(object, budget) {
  assertMesh(object.mesh);
  let triangleCount = 0;
  const polygons = [];
  const vertices = object.mesh.vertices.map(vertex => transformObjectVertex(vertex, object.transform));
  const triangles = [];
  for (let faceIndex = 0; faceIndex < object.mesh.faces.length; faceIndex++) {
    const face = object.mesh.faces[faceIndex];
    const color = object.material?.faceColors?.[faceIndex] || object.material?.baseColorFactor?.slice(0, 3) || [0.3, 0.91, 0.83];
    for (const triangle of triangulateConvexFace(object.mesh, face)) {
      triangleCount++;
      if (triangleCount > MAX_BOOLEAN_INPUT_TRIANGLES) throw new TypeError("Each selected part must have at most 10,000 triangles for a solid operation.");
      triangles.push(triangle);
      const polygon = createBooleanPolygon(triangle.map(index => vertices[index]), color);
      if (polygon) polygons.push(polygon);
    }
  }
  if (!polygons.length) throw new TypeError("The selected part has no valid surface triangles.");
  if (budget.polygonCount + polygons.length > MAX_BOOLEAN_OUTPUT_POLYGONS) throw new TypeError("The solid operation input exceeds its safe surface limit.");
  budget.polygonCount += polygons.length;
  const check = validateClosedMesh({ vertices, faces: triangles });
  if (!check.valid) throw new TypeError("Repair both parts before a solid operation: " + check.errors.join(" "));
  return polygons;
}

function runBooleanOperation(firstPolygons, secondPolygons, operation, budget) {
  const first = new BooleanBspNode(budget), second = new BooleanBspNode(budget);
  first.build(firstPolygons);
  second.build(secondPolygons);
  if (operation === "union") {
    first.clipTo(second); second.clipTo(first); second.invert(); second.clipTo(first); second.invert();
    first.build(second.allPolygons());
    return first.allPolygons();
  }
  if (operation === "subtract") {
    first.invert(); first.clipTo(second); second.clipTo(first); second.invert(); second.clipTo(first);
    second.invert(); first.build(second.allPolygons()); first.invert();
    return first.allPolygons();
  }
  if (operation === "intersect") {
    first.invert(); second.clipTo(first); second.invert(); first.clipTo(second); second.clipTo(first);
    first.build(second.allPolygons()); first.invert();
    return first.allPolygons();
  }
  throw new TypeError("Choose union, subtract, or intersect for the solid operation.");
}

function conformBooleanPolygons(polygons) {
  const coordinateMap = new Map();
  const vertices = [];
  const identity = point => point.map(value => Math.round(value * 1e7)).join(",");
  const indexFor = point => {
    const key = identity(point);
    if (coordinateMap.has(key)) return coordinateMap.get(key);
    const index = vertices.length;
    vertices.push(point);
    coordinateMap.set(key, index);
    return index;
  };
  const polygonIndexes = polygons.map(polygon => polygon.vertices.map(indexFor));
  const sorted = [0, 1, 2].map(axis => vertices.map((point, index) => ({ value: point[axis], index }))
    .sort((first, second) => first.value - second.value));
  let checks = 0;
  const lowerBound = (list, value) => {
    let low = 0, high = list.length;
    while (low < high) { const middle = (low + high) >> 1; if (list[middle].value < value) low = middle + 1; else high = middle; }
    return low;
  };
  const result = [];
  for (let polygonIndex = 0; polygonIndex < polygons.length; polygonIndex++) {
    const polygon = polygons[polygonIndex], indexes = polygonIndexes[polygonIndex], expanded = [];
    for (let edgeIndex = 0; edgeIndex < indexes.length; edgeIndex++) {
      const startIndex = indexes[edgeIndex], endIndex = indexes[(edgeIndex + 1) % indexes.length];
      const start = vertices[startIndex], end = vertices[endIndex];
      expanded.push(start);
      const direction = booleanSubtract(end, start);
      const axis = direction.reduce((best, value, index) => Math.abs(value) > Math.abs(direction[best]) ? index : best, 0);
      const lengthSquared = booleanDot(direction, direction);
      if (lengthSquared <= 1e-16) continue;
      const list = sorted[axis];
      const low = lowerBound(list, Math.min(start[axis], end[axis]) - BOOLEAN_EPSILON);
      const high = lowerBound(list, Math.max(start[axis], end[axis]) + BOOLEAN_EPSILON);
      const interior = [];
      for (let itemIndex = low; itemIndex < high; itemIndex++) {
        checks++;
        if (checks > 5000000) throw new TypeError("The solid operation exceeded its safe edge-repair limit.");
        const candidateIndex = list[itemIndex].index;
        if (candidateIndex === startIndex || candidateIndex === endIndex) continue;
        const point = vertices[candidateIndex];
        const amount = booleanDot(booleanSubtract(point, start), direction) / lengthSquared;
        if (amount <= 1e-8 || amount >= 1 - 1e-8) continue;
        const projected = start.map((value, axisIndex) => value + direction[axisIndex] * amount);
        if (Math.hypot(...booleanSubtract(point, projected)) <= BOOLEAN_EPSILON) interior.push({ amount, point });
      }
      interior.sort((first, second) => first.amount - second.amount);
      for (const item of interior) expanded.push(item.point);
    }
    const conformed = createBooleanPolygon(expanded, polygon.color, true);
    if (conformed) result.push(conformed);
  }
  return result;
}

export function applyMeshBoolean(objects, targetId, toolId, operation, { resultName } = {}) {
  if (!Array.isArray(objects) || objects.length > MAX_OBJECTS) throw new TypeError("Scene object list is invalid.");
  if (typeof targetId !== "string" || typeof toolId !== "string" || targetId === toolId) {
    throw new TypeError("Choose two different mesh parts for the solid operation.");
  }
  const target = objects.find(object => object.id === targetId), tool = objects.find(object => object.id === toolId);
  if (!target || !tool) throw new TypeError("Both selected mesh parts must still exist in the scene.");
  if (!["union", "subtract", "intersect"].includes(operation)) throw new TypeError("Choose union, subtract, or intersect for the solid operation.");
  const budget = { splits: 0, polygonCount: 0 };
  const material = target.material || { baseColorFactor: [0.3, 0.91, 0.83, 1] };
  const rawPolygons = runBooleanOperation(meshBooleanPolygons(target, budget), meshBooleanPolygons(tool, budget), operation, budget);
  const polygons = conformBooleanPolygons(rawPolygons);
  if (!polygons.length) throw new TypeError("The solid operation produced no overlapping printable volume.");
  const vertices = [], faces = [], faceColors = [], vertexMap = new Map();
  let triangles = 0;
  for (const polygon of polygons) {
    if (polygon.vertices.length < 3) continue;
    const face = polygon.vertices.map(vertex => {
      const key = vertex.map(value => Math.round(value * 1e7)).join(",");
      if (vertexMap.has(key)) return vertexMap.get(key);
      if (vertices.length >= MAX_VERTICES) throw new TypeError("The solid operation exceeds the editor vertex limit.");
      const index = vertices.length;
      vertices.push(vertex.slice());
      vertexMap.set(key, index);
      return index;
    });
    if (new Set(face).size < 3) continue;
    triangles += face.length;
    if (triangles > MAX_TRIANGLES) throw new TypeError("The solid operation exceeds the editor triangle limit.");
    const center = polygon.vertices.reduce((sum, vertex) => sum.map((value, axis) => value + vertex[axis]), [0, 0, 0])
      .map(value => value / polygon.vertices.length);
    const centerIndex = vertices.length;
    vertices.push(center);
    for (let index = 0; index < face.length; index++) {
      faces.push([centerIndex, face[index], face[(index + 1) % face.length]]);
      faceColors.push(polygon.color.slice(0, 3));
    }
  }
  const mesh = { vertices, faces };
  assertMesh(mesh);
  const check = validateClosedMesh(mesh);
  if (!check.valid) {
    throw new TypeError("The solid operation did not produce a consistently closed mesh. " + check.errors.join(" "));
  }
  const result = createMeshObject(mesh, {
    id: target.id, name: resultName || target.name, kind: "mesh", primitiveShape: null,
    material: { ...material, faceColors }
  });
  const remaining = objects.filter(object => object.id !== targetId && object.id !== toolId);
  return appendMeshObject(remaining, result);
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

function objIdentifier(value, fallback) {
  return String(value || "").replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^[_-]+|[_-]+$/g, "").slice(0, 60) || fallback;
}

export function exportObjMtlPackage(objects) {
  if (!Array.isArray(objects) || objects.length > MAX_OBJECTS) throw new TypeError("Scene object list is invalid.");
  const materialLibraryName = "abshdy-scene.mtl";
  const objLines = ["# Abshdy editable 3D scene", "# Units: mm (all exported vertices)", "mtllib " + materialLibraryName];
  const mtlLines = ["# Abshdy per-part and per-face colors"];
  const addMaterial = (name, color) => {
    const [red, green, blue, alpha] = color;
    mtlLines.push(
      "newmtl " + name,
      "Ka 0.00000 0.00000 0.00000",
      "Kd " + [red, green, blue].map(value => value.toFixed(5)).join(" "),
      "Ks 0.00000 0.00000 0.00000",
      "d " + alpha.toFixed(5),
      "illum 2",
      ""
    );
  };
  let vertexOffset = 0;
  for (let index = 0; index < objects.length; index++) {
    const object = objects[index];
    assertMesh(object.mesh);
    const objectName = String(object.name || "Object").replace(/[\r\n\u0000-\u001f]/g, " ").trim().replace(/\s+/g, "_").slice(0, 60) || "Object_" + (index + 1);
    const materialName = "part_" + (index + 1) + "_" + objIdentifier(object.id || objectName, "material");
    const material = normalizeMeshMaterial(object.material || { baseColorFactor: [0.3, 0.91, 0.83, 1] }, object.mesh.faces.length);
    const baseColor = material.baseColorFactor;
    const baseRgb = baseColor.slice(0, 3);
    objLines.push("o " + objectName, "usemtl " + materialName);
    for (const vertex of object.mesh.vertices) {
      objLines.push("v " + transformObjectVertex(vertex, object.transform).map(value => value.toFixed(5)).join(" "));
    }
    addMaterial(materialName, baseColor);
    const faceMaterialNames = new Map();
    let activeMaterial = materialName;
    for (let faceIndex = 0; faceIndex < object.mesh.faces.length; faceIndex++) {
      const face = object.mesh.faces[faceIndex];
      const faceColor = material.faceColors?.[faceIndex];
      let faceMaterialName = materialName;
      if (faceColor && faceColor.some((value, axis) => Math.abs(value - baseRgb[axis]) > 1e-8)) {
        const key = faceColor.map(value => value.toFixed(5)).join(",");
        faceMaterialName = faceMaterialNames.get(key);
        if (!faceMaterialName) {
          faceMaterialName = materialName + "_surface_" + (faceMaterialNames.size + 1);
          faceMaterialNames.set(key, faceMaterialName);
          addMaterial(faceMaterialName, [...faceColor, baseColor[3]]);
        }
      }
      if (faceMaterialName !== activeMaterial) {
        objLines.push("usemtl " + faceMaterialName);
        activeMaterial = faceMaterialName;
      }
      objLines.push("f " + face.map(faceIndex => faceIndex + vertexOffset + 1).join(" "));
    }
    vertexOffset += object.mesh.vertices.length;
  }
  return {
    obj: objLines.join("\n") + "\n",
    mtl: mtlLines.join("\n") + "\n",
    materialLibraryName
  };
}

