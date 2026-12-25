const MAX_FILE_BYTES = 24 * 1024 * 1024;
const MAX_VERTICES = 250000;
const MAX_TRIANGLES = 250000;
const MAX_OBJECTS = 64;
const MAX_TEXTURE_BYTES = 8 * 1024 * 1024;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

function finiteVector(value, size, fallback, label) {
  if (value === undefined) return fallback.slice();
  if (!Array.isArray(value) || value.length !== size || value.some(item => !Number.isFinite(item))) {
    throw new TypeError("GLB " + label + " is invalid.");
  }
  return value.slice();
}

function multiplyMatrices(a, b) {
  const out = new Array(16).fill(0);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      for (let index = 0; index < 4; index++) out[column * 4 + row] += a[index * 4 + row] * b[column * 4 + index];
    }
  }
  return out;
}

function localNodeMatrix(node) {
  if (node.matrix !== undefined) {
    if (!Array.isArray(node.matrix) || node.matrix.length !== 16 || node.matrix.some(value => !Number.isFinite(value))) {
      throw new TypeError("GLB node matrix is invalid.");
    }
    return node.matrix.slice();
  }
  const translation = finiteVector(node.translation, 3, [0, 0, 0], "node translation");
  const scale = finiteVector(node.scale, 3, [1, 1, 1], "node scale");
  const rotation = finiteVector(node.rotation, 4, [0, 0, 0, 1], "node rotation");
  const length = Math.hypot(...rotation);
  if (!Number.isFinite(length) || length < 1e-9) throw new TypeError("GLB node rotation is invalid.");
  const [x, y, z, w] = rotation.map(value => value / length);
  const [sx, sy, sz] = scale;
  const xx = x * x, yy = y * y, zz = z * z;
  const xy = x * y, xz = x * z, yz = y * z;
  const wx = w * x, wy = w * y, wz = w * z;
  return [
    (1 - 2 * (yy + zz)) * sx, (2 * (xy + wz)) * sx, (2 * (xz - wy)) * sx, 0,
    (2 * (xy - wz)) * sy, (1 - 2 * (xx + zz)) * sy, (2 * (yz + wx)) * sy, 0,
    (2 * (xz + wy)) * sz, (2 * (yz - wx)) * sz, (1 - 2 * (xx + yy)) * sz, 0,
    translation[0], translation[1], translation[2], 1
  ];
}

function transformPosition(matrix, position) {
  const [x, y, z] = position;
  const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
  if (!Number.isFinite(w) || Math.abs(w) < 1e-12) throw new TypeError("GLB node transform is invalid.");
  const result = [
    (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) / w * 1000,
    (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) / w * 1000,
    (matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]) / w * 1000
  ];
  if (result.some(value => !Number.isFinite(value) || Math.abs(value) > 1e7)) {
    throw new TypeError("GLB vertex exceeds the safe millimeter range.");
  }
  return result;
}

function decodeDataUri(uri) {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]*={0,2})$/i.exec(uri);
  if (!match) throw new TypeError("GLB image data URI is unsupported or invalid.");
  const binary = atob(match[2]);
  if (binary.length > MAX_TEXTURE_BYTES) throw new TypeError("GLB embedded texture exceeds 8 MiB.");
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return { mimeType: match[1].toLowerCase(), bytes };
}

function getBufferViewBytes(json, binary, index, maxBytes = MAX_TEXTURE_BYTES) {
  if (!Number.isSafeInteger(index) || index < 0 || index >= (json.bufferViews || []).length) {
    throw new TypeError("GLB buffer view is out of range.");
  }
  const view = json.bufferViews[index];
  const start = view.byteOffset || 0;
  const length = view.byteLength;
  if (view.buffer !== 0 || !Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(length) || length < 0 ||
      length > maxBytes || start + length > binary.length) {
    throw new TypeError("GLB buffer view is invalid or exceeds its embedded data.");
  }
  return binary.slice(start, start + length);
}

function readImage(json, binary, index, imageCache) {
  const image = json.images?.[index];
  if (!image) throw new TypeError("GLB material image is out of range.");
  const cacheKey = typeof image.uri === "string" ? "uri:" + image.uri : "view:" + image.bufferView + ":" + image.mimeType;
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);
  let decoded;
  if (typeof image.uri === "string") {
    if (!image.uri.startsWith("data:")) throw new TypeError("GLB external images are not fetched; embed the texture in the file.");
    decoded = decodeDataUri(image.uri);
  } else {
    if (!Number.isSafeInteger(image.bufferView) || !/^image\/(?:png|jpeg|webp)$/i.test(image.mimeType || "")) {
      throw new TypeError("GLB embedded image type is unsupported.");
    }
    decoded = { mimeType: image.mimeType.toLowerCase(), bytes: getBufferViewBytes(json, binary, image.bufferView) };
  }
  imageCache.set(cacheKey, decoded);
  return decoded;
}

function readMaterials(json, binary) {
  const textures = json.textures || [];
  const imageCache = new Map();
  const countedImages = new Set();
  let embeddedTextureBytes = 0;
  return (json.materials || []).map(material => {
    const pbr = material.pbrMetallicRoughness || {};
    const color = finiteVector(pbr.baseColorFactor, 4, [1, 1, 1, 1], "base color");
    if (color.some(value => value < 0 || value > 1)) throw new TypeError("GLB base color must be between zero and one.");
    const metallicFactor = pbr.metallicFactor ?? 1;
    const roughnessFactor = pbr.roughnessFactor ?? 1;
    if (![metallicFactor, roughnessFactor].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
      throw new TypeError("GLB PBR material factors are invalid.");
    }
    const alphaMode = material.alphaMode ?? "OPAQUE";
    const alphaCutoff = material.alphaCutoff ?? 0.5;
    if (!["OPAQUE", "MASK", "BLEND"].includes(alphaMode) || !Number.isFinite(alphaCutoff) || alphaCutoff < 0 || alphaCutoff > 1) {
      throw new TypeError("GLB alpha settings are invalid.");
    }
    let baseColorTexture = null;
    if (pbr.baseColorTexture !== undefined) {
      const textureIndex = pbr.baseColorTexture.index;
      const texture = textures[textureIndex];
      if (!texture || !Number.isSafeInteger(texture.source)) throw new TypeError("GLB base color texture reference is invalid.");
      const texCoord = pbr.baseColorTexture.texCoord ?? 0;
      if (!Number.isSafeInteger(texCoord) || texCoord < 0) throw new TypeError("GLB texture coordinate set is invalid.");
      const image = readImage(json, binary, texture.source, imageCache);
      if (!countedImages.has(image.bytes)) {
        embeddedTextureBytes += image.bytes.length;
        if (embeddedTextureBytes > MAX_TEXTURE_BYTES) throw new TypeError("Combined GLB base color textures exceed 8 MiB.");
        countedImages.add(image.bytes);
      }
      baseColorTexture = { mimeType: image.mimeType, bytes: image.bytes, texCoord };
    }
    return {
      name: String(material.name || "").replace(/[\r\n\u0000-\u001f]/g, " ").slice(0, 60),
      baseColorFactor: color,
      metallicFactor,
      roughnessFactor,
      alphaMode,
      alphaCutoff,
      doubleSided: material.doubleSided === true,
      baseColorTexture
    };
  });
}

function getAccessor(json, binary, index, maxCount = MAX_VERTICES) {
  if (!Number.isSafeInteger(index) || index < 0 || index >= (json.accessors || []).length) {
    throw new TypeError("GLB accessor is out of range.");
  }
  const accessor = json.accessors[index];
  if (accessor.sparse || !Number.isSafeInteger(accessor.bufferView) || !Number.isSafeInteger(accessor.count) ||
      accessor.count < 1 || accessor.count > maxCount) {
    throw new TypeError("GLB sparse or oversized accessors are not supported.");
  }
  const view = json.bufferViews?.[accessor.bufferView];
  if (!view || view.buffer !== 0) throw new TypeError("GLB accessor does not use the embedded binary buffer.");
  const viewStart = view.byteOffset || 0;
  const viewLength = view.byteLength;
  const byteOffset = accessor.byteOffset || 0;
  if (!Number.isSafeInteger(viewStart) || viewStart < 0 || !Number.isSafeInteger(viewLength) ||
      !Number.isSafeInteger(byteOffset) || viewLength < 0 || byteOffset < 0 ||
      (view.byteStride !== undefined && (!Number.isSafeInteger(view.byteStride) || view.byteStride < 4 || view.byteStride > 252)) ||
      viewStart + viewLength > binary.length) {
    throw new TypeError("GLB accessor buffer range is invalid.");
  }
  return { accessor, viewStart, viewLength, byteOffset, byteStride: view.byteStride || 0 };
}

function readPositions(json, binary, accessorIndex) {
  const { accessor, viewStart, viewLength, byteOffset, byteStride } = getAccessor(json, binary, accessorIndex);
  if (accessor.componentType !== 5126 || accessor.type !== "VEC3" || accessor.normalized === true) {
    throw new TypeError("GLB POSITION accessor must contain float VEC3 values.");
  }
  const stride = byteStride || 12;
  if (stride < 12 || stride > 252 || stride % 4 !== 0 || (viewStart + byteOffset) % 4 !== 0 ||
      (accessor.count - 1) * stride + byteOffset + 12 > viewLength) {
    throw new TypeError("GLB POSITION accessor exceeds its buffer view.");
  }
  const data = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
  const vertices = [];
  for (let index = 0; index < accessor.count; index++) {
    const offset = viewStart + byteOffset + index * stride;
    const vertex = [data.getFloat32(offset, true), data.getFloat32(offset + 4, true), data.getFloat32(offset + 8, true)];
    if (vertex.some(value => !Number.isFinite(value))) throw new TypeError("GLB POSITION contains a non-finite value.");
    vertices.push(vertex);
  }
  return vertices;
}

function readIndices(json, binary, accessorIndex, vertexCount) {
  const { accessor, viewStart, viewLength, byteOffset, byteStride } = getAccessor(json, binary, accessorIndex, MAX_TRIANGLES * 3);
  if (accessor.type !== "SCALAR" || accessor.normalized === true || ![5121, 5123, 5125].includes(accessor.componentType)) {
    throw new TypeError("GLB index accessor must contain unsigned scalar values.");
  }
  const size = accessor.componentType === 5121 ? 1 : accessor.componentType === 5123 ? 2 : 4;
  const stride = byteStride || size;
  if (byteStride || stride < size || stride % size !== 0 || (viewStart + byteOffset) % size !== 0 ||
      (accessor.count - 1) * stride + byteOffset + size > viewLength) {
    throw new TypeError("GLB index accessor exceeds its buffer view.");
  }
  const data = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
  const indices = [];
  for (let index = 0; index < accessor.count; index++) {
    const offset = viewStart + byteOffset + index * stride;
    const value = size === 1 ? data.getUint8(offset) : size === 2 ? data.getUint16(offset, true) : data.getUint32(offset, true);
    if (value >= vertexCount) throw new TypeError("GLB primitive index is out of range.");
    indices.push(value);
  }
  return indices;
}

function triangulate(indices, mode) {
  const faces = [];
  if (mode === 4) {
    if (indices.length % 3 !== 0) throw new TypeError("GLB triangle index count must be divisible by three.");
    for (let index = 0; index < indices.length; index += 3) faces.push(indices.slice(index, index + 3));
  } else if (mode === 5) {
    for (let index = 2; index < indices.length; index++) {
      faces.push(index % 2 === 0 ? [indices[index - 2], indices[index - 1], indices[index]] :
        [indices[index - 1], indices[index - 2], indices[index]]);
    }
  } else if (mode === 6) {
    for (let index = 2; index < indices.length; index++) faces.push([indices[0], indices[index - 1], indices[index]]);
  } else {
    throw new TypeError("GLB supports triangle, triangle-strip, and triangle-fan primitives only.");
  }
  if (faces.length < 1) throw new TypeError("GLB primitive contains no triangles.");
  return faces;
}

function buildPrimitive(json, binary, primitive, worldMatrix, materials) {
  if (primitive.targets?.length) throw new TypeError("GLB morph targets are not supported by this editor.");
  const positionAccessor = primitive.attributes?.POSITION;
  if (!Number.isSafeInteger(positionAccessor)) throw new TypeError("GLB primitive is missing POSITION data.");
  const sourceVertices = readPositions(json, binary, positionAccessor);
  const indices = Number.isSafeInteger(primitive.indices) ? readIndices(json, binary, primitive.indices, sourceVertices.length) :
    Array.from({ length: sourceVertices.length }, (_, index) => index);
  const faces = triangulate(indices, primitive.mode ?? 4);
  if (faces.length > MAX_TRIANGLES) throw new TypeError("GLB primitive contains too many triangles.");
  if (primitive.material !== undefined && !Number.isSafeInteger(primitive.material)) throw new TypeError("GLB material reference is invalid.");
  const material = primitive.material === undefined ? null : materials[primitive.material];
  if (primitive.material !== undefined && !material) throw new TypeError("GLB material reference is out of range.");
  return {
    mesh: { vertices: sourceVertices.map(vertex => transformPosition(worldMatrix, vertex)), faces },
    material
  };
}

function meshLabel(json, node, mesh, primitiveIndex, material) {
  return [node.name || mesh.name || "Imported GLB", material?.name || "", "Part " + (primitiveIndex + 1)]
    .filter(Boolean).join(" · ").slice(0, 60);
}

export function parseGlbScene(input) {
  let bytes;
  if (input instanceof ArrayBuffer) bytes = new Uint8Array(input);
  else if (ArrayBuffer.isView(input)) bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  else throw new TypeError("Choose a GLB ArrayBuffer or byte view.");
  if (bytes.length < 20 || bytes.length > MAX_FILE_BYTES) throw new TypeError("GLB must be between 20 bytes and 24 MiB.");
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (data.getUint32(0, true) !== 0x46546c67 || data.getUint32(4, true) !== 2 || data.getUint32(8, true) !== bytes.length) {
    throw new TypeError("GLB header, version, or declared length is invalid.");
  }
  let offset = 12, json = null, binary = new Uint8Array();
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) throw new TypeError("GLB chunk header is truncated.");
    const length = data.getUint32(offset, true), type = data.getUint32(offset + 4, true);
    const start = offset + 8, end = start + length;
    if (length % 4 !== 0 || end > bytes.length) throw new TypeError("GLB chunk length is invalid.");
    if (offset === 12 && type !== JSON_CHUNK) throw new TypeError("GLB JSON chunk must be first.");
    if (type === JSON_CHUNK) {
      if (json !== null || offset !== 12) throw new TypeError("GLB JSON chunk is duplicated or misplaced.");
      try { json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(start, end)).replace(/\s+$/u, "")); }
      catch { throw new TypeError("GLB JSON chunk is invalid."); }
    } else if (type === BIN_CHUNK) {
      if (binary.length) throw new TypeError("GLB contains more than one binary chunk.");
      binary = bytes.slice(start, end);
    }
    offset = end;
  }
  if (!json || json.asset?.version !== "2.0") throw new TypeError("GLB must contain glTF 2.0 JSON data.");
  if (json.extensionsRequired?.length) throw new TypeError("GLB requires unsupported extensions.");
  const buffers = json.buffers || [];
  if (buffers.length > 1 || (buffers[0]?.uri !== undefined)) throw new TypeError("GLB external or multiple buffers are not supported.");
  if (buffers.length && (!Number.isSafeInteger(buffers[0].byteLength) || buffers[0].byteLength > binary.length ||
      binary.length - buffers[0].byteLength > 3)) throw new TypeError("GLB embedded buffer length is invalid.");
  if ((json.bufferViews?.length || json.accessors?.length) && buffers.length !== 1) {
    throw new TypeError("GLB geometry and images must use one embedded binary buffer.");
  }
  if (buffers.length) binary = binary.subarray(0, buffers[0].byteLength);
  const materials = readMaterials(json, binary);
  const meshes = json.meshes || [], nodes = json.nodes || [];
  const output = [];
  let totalVertices = 0, totalTriangles = 0;
  const appendNode = (nodeIndex, parentMatrix, ancestry) => {
    if (!Number.isSafeInteger(nodeIndex) || nodeIndex < 0 || nodeIndex >= nodes.length) throw new TypeError("GLB node reference is out of range.");
    if (ancestry.has(nodeIndex) || ancestry.size > 128) throw new TypeError("GLB node hierarchy contains a cycle or is too deep.");
    const node = nodes[nodeIndex];
    const worldMatrix = multiplyMatrices(parentMatrix, localNodeMatrix(node));
    if (node.mesh !== undefined) {
      const mesh = meshes[node.mesh];
      if (!mesh || !Array.isArray(mesh.primitives)) throw new TypeError("GLB mesh reference is invalid.");
      for (let primitiveIndex = 0; primitiveIndex < mesh.primitives.length; primitiveIndex++) {
        const primitive = buildPrimitive(json, binary, mesh.primitives[primitiveIndex], worldMatrix, materials);
        totalVertices += primitive.mesh.vertices.length;
        totalTriangles += primitive.mesh.faces.length;
        if (totalVertices > MAX_VERTICES || totalTriangles > MAX_TRIANGLES || output.length >= MAX_OBJECTS) {
          throw new TypeError("GLB scene exceeds the editor object, vertex, or triangle limits.");
        }
        output.push({ name: meshLabel(json, node, mesh, primitiveIndex, primitive.material), ...primitive });
      }
    }
    const nextAncestry = new Set(ancestry);
    nextAncestry.add(nodeIndex);
    for (const child of node.children || []) appendNode(child, worldMatrix, nextAncestry);
  };
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const scenes = json.scenes || [];
  if (scenes.length) {
    const sceneIndex = json.scene ?? 0;
    const scene = scenes[sceneIndex];
    if (!scene || !Array.isArray(scene.nodes)) throw new TypeError("GLB default scene is invalid.");
    for (const root of scene.nodes) appendNode(root, identity, new Set());
  } else {
    const childSet = new Set(nodes.flatMap(node => node.children || []));
    for (let index = 0; index < nodes.length; index++) if (!childSet.has(index)) appendNode(index, identity, new Set());
    if (!nodes.length) {
      for (const mesh of meshes) for (let primitiveIndex = 0; primitiveIndex < (mesh.primitives || []).length; primitiveIndex++) {
        const primitive = buildPrimitive(json, binary, mesh.primitives[primitiveIndex], identity, materials);
        totalVertices += primitive.mesh.vertices.length;
        totalTriangles += primitive.mesh.faces.length;
        if (totalVertices > MAX_VERTICES || totalTriangles > MAX_TRIANGLES || output.length >= MAX_OBJECTS) {
          throw new TypeError("GLB scene exceeds the editor limits.");
        }
        output.push({ name: meshLabel(json, {}, mesh, primitiveIndex, primitive.material), ...primitive });
      }
    }
  }
  if (!output.length) throw new TypeError("GLB does not contain any triangle mesh parts.");
  return { objects: output, units: "mm", sourceUnits: "m" };
}
