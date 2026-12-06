import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const turn = 2 * Math.PI;
export const { lerp, smoothstep } = THREE.MathUtils;

const sphere = new THREE.SphereGeometry(1, 28, 18);
const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x231e28, roughness: 0.29 });
const forward = new THREE.Vector3(0, 0, 1);

export function part(name, mesh) {
  mesh.name = name;
  return mesh;
}

export function oval(material, position, scale) {
  const mesh = new THREE.Mesh(sphere, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  return mesh;
}

// Each row follows the length of the surface. The columns trace its cross section.
export function surface(rows, columns, closed, sample) {
  const width = closed ? columns : columns + 1;
  const positions = [];
  const colors = [];
  const indices = [];
  const position = new THREE.Vector3();
  const color = new THREE.Color();
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column < width; column++) {
      sample(row / rows, column / columns, position, color);
      positions.push(position.x, position.y, position.z);
      colors.push(color.r, color.g, color.b);
    }
    for (let column = 0; row > 0 && column < columns; column++) {
      const start = (row - 1) * width;
      const a = start + column;
      const b = start + (column + 1) % width;
      indices.push(a, b, a + width, b, b + width, a + width);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function path(points) {
  return new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
}

export function sweep(curve, radius, paint, { rows = 22, sides = 10, flatten = 1 } = {}) {
  const { normals, binormals } = curve.computeFrenetFrames(rows, false);
  const centers = curve.getSpacedPoints(rows);
  return surface(rows, sides, true, (t, u, position, color) => {
    const row = Math.round(t * rows);
    const angle = u * turn;
    const r = Math.max(0.0003, radius(t, angle));
    position.copy(centers[row])
      .addScaledVector(normals[row], r * Math.cos(angle))
      .addScaledVector(binormals[row], r * Math.sin(angle) * flatten);
    paint(t, angle, color, position);
  });
}

export function coloredMesh(geometries, options = {}) {
  const geometry = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries);
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.53, ...options,
  }));
}

export function addDarkEye(model, position, direction, size, rim) {
  const eye = new THREE.Group();
  eye.position.set(...position);
  eye.quaternion.setFromUnitVectors(forward, new THREE.Vector3(...direction).normalize());
  eye.add(
    oval(rim, [0, 0, 0], [size, size * 0.83, size * 0.48]),
    oval(eyeMaterial, [0, 0, size * 0.39], [size * 0.72, size * 0.58, size * 0.19]),
  );
  model.add(eye);
}

export function fitSpecimen(model, span) {
  const bounds = new THREE.Box3().setFromObject(model, true);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = span / Math.max(size.x, size.y, size.z);
  model.scale.multiplyScalar(scale);
  model.position.addScaledVector(center, -scale);
  const pivot = new THREE.Group();
  pivot.add(model);
  return { pivot, height: size.y * scale };
}
