import { combineMeshObjects, getMeshObjectWorldAxisPlane, splitMeshObjectIntoEqualParts } from "./mesh-editor.js";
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

export function checkBuildVolumeFit(report, bedDimensionsMm) {
  if (!report || typeof report !== "object" || !Array.isArray(report.dimensionsMm) ||
      report.dimensionsMm.length !== 3 || !Array.isArray(bedDimensionsMm) || bedDimensionsMm.length !== 3) {
    throw new TypeError("Provide a part inspection and three printer bed dimensions in millimeters.");
  }
  if (!report.valid) return { valid: false, fits: false, reason: "mesh" };
  const part = report.dimensionsMm;
  if (part.some(value => !Number.isFinite(value) || value < 0)) {
    throw new TypeError("Part dimensions must be finite, non-negative millimeter values.");
  }
  if (bedDimensionsMm.some(value => !Number.isFinite(value) || value <= 0 || value > 10000)) {
    throw new TypeError("Printer bed dimensions must be greater than zero and no more than 10000 mm.");
  }
  const axes = ["X", "Y", "Z"];
  const oversizedAxes = axes.filter((_, index) => part[index] > bedDimensionsMm[index] + 1e-6);
  return {
    valid: true,
    fits: oversizedAxes.length === 0,
    dimensionsMm: part.slice(),
    bedDimensionsMm: bedDimensionsMm.slice(),
    oversizedAxes
  };
}

export function suggestBuildVolumeOrientations(report, bedDimensionsMm) {
  const current = checkBuildVolumeFit(report, bedDimensionsMm);
  if (!current.valid) return { valid: false, orientations: [] };

  const axes = ["X", "Y", "Z"];
  const permutations = [
    [0, 1, 2], [0, 2, 1], [1, 0, 2],
    [1, 2, 0], [2, 0, 1], [2, 1, 0]
  ];
  return {
    valid: true,
    orientations: permutations.map(sourceIndices => {
      const dimensionsMm = sourceIndices.map(index => report.dimensionsMm[index]);
      return {
        sourceAxes: sourceIndices.map(index => axes[index]),
        dimensionsMm,
        fits: dimensionsMm.every((dimension, axis) => dimension <= bedDimensionsMm[axis] + 1e-6)
      };
    })
  };
}

const AXES = ["X", "Y", "Z"];
const PRINT_PIECE_LIMIT = 12;

function tryBuildVolumeSlice(objects, part, fit, bed, available, createId) {
  const axes = fit.oversizedAxes.map(axis => {
    const index = AXES.indexOf(axis);
    return { axis, index, ratio: part.dimensionsMm[index] / bed[index] };
  }).sort((first, second) => second.ratio - first.ratio);
  const source = objects.find(object => object.id === part.objectId);
  let attempted = false;
  for (const { axis, index } of axes) {
    const limit = bed[index];
    const minimumPieces = Math.ceil((part.dimensionsMm[index] - 1e-6) / limit);
    const maximumPieces = Math.min(available, minimumPieces + 2);
    if (minimumPieces > maximumPieces) continue;
    attempted = true;
    const plane = getMeshObjectWorldAxisPlane(source, index);
    for (let count = minimumPieces; count <= maximumPieces; count++) {
      let split;
      try {
        split = splitMeshObjectIntoEqualParts(objects, part.objectId, {
          normal: plane.normal, parts: count, gap: 0, createId
        });
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        continue;
      }
      const reports = split.partIds.map(id => inspectMeshForPrint(split.objects, id));
      if (reports.some(report => !report.valid || report.dimensionsMm[index] > limit + 1e-6)) continue;
      const cutPositionsMm = split.cutOffsets.map(offset => plane.originCoordinate + offset * plane.worldUnitsPerLocalUnit);
      return { status: "ready", cut: { axis, cutPositionsMm }, reports, objects: split.objects };
    }
  }
  return { status: attempted ? "manual-cut" : "piece-limit" };
}

export function planBuildVolumeSplit(objects, objectId, bedDimensionsMm, createId) {
  const source = inspectMeshForPrint(objects, objectId);
  const initialFit = checkBuildVolumeFit(source, bedDimensionsMm);
  if (!initialFit.valid) return { status: "open" };
  if (initialFit.fits) return { status: "fits" };
  if (typeof createId !== "function") throw new TypeError("A local ID generator is required.");

  let scene = objects;
  const pieces = [source];
  const cuts = [];
  for (let index = 0; index < pieces.length;) {
    const part = pieces[index];
    const fit = checkBuildVolumeFit(part, bedDimensionsMm);
    if (fit.fits) {
      index++;
      continue;
    }

    // The selected piece will be replaced, so its slot also counts toward the available piece budget.
    const available = PRINT_PIECE_LIMIT - pieces.length + 1;
    const slice = tryBuildVolumeSlice(scene, part, fit, bedDimensionsMm, available, createId);
    if (slice.status !== "ready") return { status: slice.status };
    cuts.push(slice.cut);
    scene = slice.objects;
    pieces.splice(index, 1, ...slice.reports);
  }
  const partIds = pieces.map(piece => piece.objectId);
  const reports = pieces.map((piece, index) => ({ ...piece, name: source.name.slice(0, 54) + " · " + (index + 1) }));
  const namesById = new Map(reports.map(piece => [piece.objectId, piece.name]));
  scene = scene.map(object => {
    const name = namesById.get(object.id);
    return name === undefined ? object : { ...object, name };
  });
  combineMeshObjects(scene);
  return { status: "ready", cuts, reports, objects: scene, partIds };
}

export function placeMeshObjectOnBuildPlate(objects, objectId, bedDimensionsMm, bedOrigin = "centered") {
  const object = Array.isArray(objects) ? objects.find(item => item.id === objectId) : null;
  if (!object) throw new TypeError("Choose a mesh part before placing it on the build plate.");
  if (bedOrigin !== "centered" && bedOrigin !== "corner") {
    throw new TypeError("Choose a centered or corner printer-bed origin.");
  }
  const report = inspectMeshForPrint(objects, objectId);
  if (!report.valid) throw new TypeError("Only a closed printable mesh can be placed on the build plate.");
  if (!checkBuildVolumeFit(report, bedDimensionsMm).fits) {
    throw new TypeError("The selected part does not fit the entered build volume in this orientation.");
  }

  const worldMesh = combineMeshObjects([object]);
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (const vertex of worldMesh.vertices) {
    for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], vertex[axis]);
      maximum[axis] = Math.max(maximum[axis], vertex[axis]);
    }
  }
  const delta = bedOrigin === "centered" ? [
    -(minimum[0] + maximum[0]) / 2,
    -(minimum[1] + maximum[1]) / 2,
    -minimum[2]
  ] : [-minimum[0], -minimum[1], -minimum[2]];
  if (delta.every(value => Math.abs(value) < 1e-9)) return objects;

  const position = object.transform.position.map((value, axis) => value + delta[axis]);
  if (position.some(value => !Number.isFinite(value) || Math.abs(value) > 1000)) {
    throw new TypeError("The placed part would exceed the editor position limits.");
  }
  const placed = {
    ...object,
    transform: {
      position,
      rotation: [...object.transform.rotation],
      scale: [...object.transform.scale]
    }
  };
  return objects.map(item => item === object ? placed : item);
}

