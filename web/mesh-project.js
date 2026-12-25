import { appendMeshObject, createMeshObject } from "./mesh-editor.js";

const PROJECT_FORMAT = "ABSHDY-3D-PROJECT";
const PROJECT_VERSION = 1;
const MAX_PROJECT_OBJECTS = 64;
const MAX_PROJECT_HISTORY_STATES = 8;
const MAX_PROJECT_HISTORY_VERTICES = 500000;
const MAX_PROJECT_HISTORY_TRIANGLES = 500000;
const MAX_PROJECT_TEXTURE_BYTES = 24 * 1024 * 1024;
const MAX_PROJECT_HISTORY_TEXTURE_BYTES = 48 * 1024 * 1024;
export const MAX_MESH_PROJECT_BYTES = 64 * 1024 * 1024;

function bytesToBase64(bytes) {
  if (!(bytes instanceof Uint8Array) || typeof globalThis.btoa !== "function") {
    throw new TypeError("This browser cannot encode project texture data.");
  }
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return globalThis.btoa(binary);
}

function base64ToBytes(value) {
  const maximumLength = Math.ceil(8 * 1024 * 1024 / 3) * 4;
  if (typeof value !== "string" || value.length > maximumLength ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value) ||
      typeof globalThis.atob !== "function") {
    throw new TypeError("Project texture data is invalid or exceeds the safe limit.");
  }
  let decoded;
  try { decoded = globalThis.atob(value); } catch {
    throw new TypeError("Project texture data is invalid.");
  }
  if (decoded.length > 8 * 1024 * 1024) throw new TypeError("Project texture data exceeds the safe limit.");
  const bytes = new Uint8Array(decoded.length);
  for (let offset = 0; offset < decoded.length; offset += 0x8000) {
    const end = Math.min(decoded.length, offset + 0x8000);
    for (let index = offset; index < end; index++) bytes[index] = decoded.charCodeAt(index);
  }
  return bytes;
}

function projectReplacer(_key, value) {
  if (value instanceof Uint8Array) return { __abshdy3dBytes: bytesToBase64(value) };
  return value;
}

function projectReviver(_key, value) {
  if (value && typeof value === "object" && !Array.isArray(value) &&
      Object.keys(value).length === 1 && typeof value.__abshdy3dBytes === "string") {
    return base64ToBytes(value.__abshdy3dBytes);
  }
  return value;
}

function boundedVector(value, minimum, maximum, label) {
  if (!Array.isArray(value) || value.length !== 3 ||
      value.some(component => !Number.isFinite(component) || component < minimum || component > maximum)) {
    throw new TypeError("Project " + label + " values are invalid or outside the editor limits.");
  }
  return value.slice();
}

function normalizeScene(objects, selectedObjectId) {
  if (!Array.isArray(objects) || objects.length > MAX_PROJECT_OBJECTS) {
    throw new TypeError("A project can contain at most 64 mesh parts.");
  }
  if (typeof selectedObjectId !== "string") throw new TypeError("Project selection data is invalid.");
  let normalized = [];
  for (const source of objects) {
    if (!source || typeof source !== "object" || Array.isArray(source) ||
        !source.mesh || !Array.isArray(source.mesh.vertices) || !Array.isArray(source.mesh.faces)) {
      throw new TypeError("Project contains an invalid mesh part.");
    }
    const kind = source.kind ?? "mesh";
    if (typeof kind !== "string" || kind.length > 32) throw new TypeError("Project mesh type is invalid.");
    const object = createMeshObject({
      vertices: source.mesh.vertices.map(vertex => Array.isArray(vertex) ? vertex.slice(0, 3) : vertex),
      faces: source.mesh.faces.map(face => Array.isArray(face) ? face.slice() : face)
    }, {
      id: source.id,
      name: source.name,
      kind,
      primitiveShape: source.primitiveShape ?? null,
      material: source.material ?? null
    });
    const transform = source.transform;
    if (!transform || typeof transform !== "object" || Array.isArray(transform)) {
      throw new TypeError("Project mesh transform is missing.");
    }
    object.transform = {
      position: boundedVector(transform.position, -1000, 1000, "position"),
      rotation: boundedVector(transform.rotation, -3600, 3600, "rotation"),
      scale: boundedVector(transform.scale, 0.05, 100, "scale")
    };
    normalized = appendMeshObject(normalized, object);
  }
  if (selectedObjectId && !normalized.some(object => object.id === selectedObjectId)) {
    throw new TypeError("Project selection does not match a mesh part.");
  }
  return { objects: normalized, selectedObjectId };
}

function sceneCost(scene) {
  let vertices = 0, triangles = 0, textureBytes = 0;
  for (const object of scene.objects) {
    vertices += object.mesh.vertices.length;
    for (const face of object.mesh.faces) triangles += face.length - 2;
    textureBytes += object.material?.baseColorTexture?.bytes?.length || 0;
  }
  return { vertices, triangles, textureBytes };
}

function historyCost(current, undoStack, redoStack) {
  const total = { ...sceneCost(current) };
  for (const snapshot of [...undoStack, ...redoStack]) {
    const cost = sceneCost(snapshot);
    total.vertices += cost.vertices;
    total.triangles += cost.triangles;
    total.textureBytes += cost.textureBytes;
  }
  return total;
}

function removeOldestHistory(undoStack, redoStack) {
  if (!undoStack.length && !redoStack.length) return false;
  if (undoStack.length >= redoStack.length && undoStack.length) undoStack.shift();
  else redoStack.shift();
  return true;
}

function utf8Size(text) {
  if (typeof globalThis.TextEncoder !== "function") throw new TypeError("This browser cannot size a project file safely.");
  return new TextEncoder().encode(text).byteLength;
}

export function serializeMeshProject({
  objects, selectedObjectId = "", undoStack = [], redoStack = [], historyTruncated = false
} = {}) {
  const scene = normalizeScene(objects, selectedObjectId);
  if (!Array.isArray(undoStack) || !Array.isArray(redoStack)) throw new TypeError("Project edit history is invalid.");
  let undo = undoStack.slice(-MAX_PROJECT_HISTORY_STATES).map(snapshot =>
    normalizeScene(snapshot?.objects, snapshot?.selectedObjectId ?? ""));
  let redo = redoStack.slice(-MAX_PROJECT_HISTORY_STATES).map(snapshot =>
    normalizeScene(snapshot?.objects, snapshot?.selectedObjectId ?? ""));
  let truncated = Boolean(historyTruncated) || undo.length !== undoStack.length || redo.length !== redoStack.length;
  const currentCost = sceneCost(scene);
  if (currentCost.textureBytes > MAX_PROJECT_TEXTURE_BYTES) {
    throw new TypeError("The current scene has too much embedded texture data for a project file.");
  }

  while (undo.length + redo.length > MAX_PROJECT_HISTORY_STATES ||
      historyCost(scene, undo, redo).vertices > MAX_PROJECT_HISTORY_VERTICES ||
      historyCost(scene, undo, redo).triangles > MAX_PROJECT_HISTORY_TRIANGLES ||
      historyCost(scene, undo, redo).textureBytes > MAX_PROJECT_HISTORY_TEXTURE_BYTES) {
    if (!removeOldestHistory(undo, redo)) throw new TypeError("The current scene exceeds the safe project limits.");
    truncated = true;
  }

  for (;;) {
    const project = {
      format: PROJECT_FORMAT,
      version: PROJECT_VERSION,
      scene,
      history: { undo, redo, truncated }
    };
    const content = JSON.stringify(project, projectReplacer, 2) + "\n";
    const bytes = utf8Size(content);
    if (bytes <= MAX_MESH_PROJECT_BYTES) return { content, bytes, historyTruncated: truncated };
    if (!removeOldestHistory(undo, redo)) {
      throw new TypeError("The current scene is larger than the 64 MiB project-file limit.");
    }
    truncated = true;
  }
}

export function deserializeMeshProject(text) {
  if (typeof text !== "string" || text.length > MAX_MESH_PROJECT_BYTES ||
      utf8Size(text) > MAX_MESH_PROJECT_BYTES) {
    throw new TypeError("Project file is larger than the 64 MiB limit.");
  }
  let project;
  try { project = JSON.parse(text, projectReviver); } catch (error) {
    if (error instanceof TypeError) throw error;
    throw new TypeError("Project file is not valid JSON.");
  }
  if (!project || project.format !== PROJECT_FORMAT || project.version !== PROJECT_VERSION) {
    throw new TypeError("This is not a supported Abshdy 3D project file.");
  }
  const scene = normalizeScene(project.scene?.objects, project.scene?.selectedObjectId ?? "");
  const history = project.history;
  if (!history || !Array.isArray(history.undo) || !Array.isArray(history.redo) ||
      history.undo.length > MAX_PROJECT_HISTORY_STATES || history.redo.length > MAX_PROJECT_HISTORY_STATES) {
    throw new TypeError("Project edit history is invalid.");
  }
  const undoStack = history.undo.map(snapshot => normalizeScene(snapshot?.objects, snapshot?.selectedObjectId ?? ""));
  const redoStack = history.redo.map(snapshot => normalizeScene(snapshot?.objects, snapshot?.selectedObjectId ?? ""));
  const cost = historyCost(scene, undoStack, redoStack);
  if (sceneCost(scene).textureBytes > MAX_PROJECT_TEXTURE_BYTES ||
      cost.vertices > MAX_PROJECT_HISTORY_VERTICES || cost.triangles > MAX_PROJECT_HISTORY_TRIANGLES ||
      cost.textureBytes > MAX_PROJECT_HISTORY_TEXTURE_BYTES) {
    throw new TypeError("Project history or embedded assets exceed the safe size limits.");
  }
  return {
    objects: scene.objects,
    selectedObjectId: scene.selectedObjectId,
    undoStack,
    redoStack,
    historyTruncated: history.truncated === true
  };
}
