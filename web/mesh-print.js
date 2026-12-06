import { combineMeshObjects } from "./mesh-editor.js";
import { validateClosedMesh } from "./photo-relief.js";

export function inspectMeshForPrint(objects, objectId) {
  if (!Array.isArray(objects) || typeof objectId !== "string") {
    throw new TypeError("Choose a mesh part to inspect.");
  }
  const object = objects.find(item => item.id === objectId);
  if (!object) throw new TypeError("The selected mesh part is no longer in the scene.");

  const mesh = combineMeshObjects([object]);
  const validation = validateClosedMesh(mesh);
  const bounds = [0, 1, 2].map(axis => {
    let minimum = Infinity;
    let maximum = -Infinity;
    for (const vertex of mesh.vertices) {
      minimum = Math.min(minimum, vertex[axis]);
      maximum = Math.max(maximum, vertex[axis]);
    }
    return { minimum, maximum, size: maximum - minimum };
  });

  return {
    objectId,
    name: object.name,
    valid: validation.valid,
    errors: validation.errors.slice(),
    triangles: validation.triangles ?? mesh.faces.length,
    dimensionsMm: bounds.map(axis => axis.size),
    volumeMm3: validation.valid && Number.isFinite(validation.signedVolumeMm3) ?
      Math.abs(validation.signedVolumeMm3) : null
  };
}
