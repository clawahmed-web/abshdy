import assert from "node:assert/strict";
import test from "node:test";
import { buildPhotoRelief, exportBinaryStl, validateClosedMesh } from "../web/photo-relief.js";

function image(width, height, shades) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const shade = shades[i] ?? 128;
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = shade;
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

function signedVolume(mesh) {
  return mesh.faces.reduce((sum, face) => {
    const [a, b, c] = face.map(index => mesh.vertices[index]);
    return sum + (
      a[0] * (b[1] * c[2] - b[2] * c[1]) +
      a[1] * (b[2] * c[0] - b[0] * c[2]) +
      a[2] * (b[0] * c[1] - b[1] * c[0])
    ) / 6;
  }, 0);
}

test("photo relief is a closed printable solid with physical dimensions", () => {
  const mesh = buildPhotoRelief(image(3, 2, [0, 80, 160, 40, 180, 255]), {
    widthMm: 90, heightMm: 45, baseMm: 2, reliefMm: 6, samples: 4
  });
  assert.deepEqual(mesh.dimensions, { widthMm: 90, heightMm: 45, depthMm: 8 });
  assert.ok(mesh.vertices.some(vertex => vertex[2] === 0));
  assert.ok(mesh.vertices.some(vertex => vertex[2] > 2));
  const checked = validateClosedMesh(mesh);
  assert.equal(checked.valid, true, checked.errors.join("; "));
  assert.equal(checked.triangles, mesh.faces.length);
  assert.ok(checked.signedVolumeMm3 > 0);
  assert.ok(signedVolume(mesh) > 0);
  assert.equal(mesh.grid.columns, 4);
  assert.equal(mesh.grid.rows, 3);
});

test("contrast and inversion alter relief heights without changing the footprint", () => {
  const source = image(2, 2, [0, 64, 192, 255]);
  const normal = buildPhotoRelief(source, { samples: 3, widthMm: 60, heightMm: 70, contrast: 1 });
  const inverted = buildPhotoRelief(source, { samples: 3, widthMm: 60, heightMm: 70, contrast: 1, invert: true });
  assert.equal(normal.vertices.length, inverted.vertices.length);
  assert.equal(normal.vertices[0][0], inverted.vertices[0][0]);
  assert.equal(normal.vertices[0][1], inverted.vertices[0][1]);
  assert.notEqual(normal.vertices[0][2], inverted.vertices[0][2]);
  assert.notEqual(normal.vertices[0][2], buildPhotoRelief(source, { samples: 3, contrast: 2 }).vertices[0][2]);
});

test("binary STL records the exact triangle count and finite unit normals", () => {
  const mesh = buildPhotoRelief(image(2, 2, [0, 64, 192, 255]), { samples: 3 });
  const bytes = exportBinaryStl(mesh);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(bytes.byteLength, 84 + mesh.faces.length * 50);
  assert.equal(view.getUint32(80, true), mesh.faces.length);
  for (let offset = 84; offset < bytes.length; offset += 50) {
    const length = Math.hypot(
      view.getFloat32(offset, true),
      view.getFloat32(offset + 4, true),
      view.getFloat32(offset + 8, true)
    );
    assert.ok(Number.isFinite(length));
    assert.ok(Math.abs(length - 1) < 1e-5);
  }
});

test("invalid images and open meshes cannot be exported", () => {
  assert.throws(() => buildPhotoRelief({ width: 2, height: 2, data: new Uint8Array(3) }), /valid RGBA/);
  const mesh = buildPhotoRelief(image(2, 2, [0, 64, 192, 255]), { samples: 3 });
  const open = { vertices: mesh.vertices, faces: mesh.faces.slice(1) };
  assert.equal(validateClosedMesh(open).valid, false);
  assert.throws(() => exportBinaryStl(open), /not closed|invalid triangle/i);
  assert.throws(() => buildPhotoRelief(image(2, 2, [0, 64, 192, 255]), { widthMm: NaN }), /finite/);
});
