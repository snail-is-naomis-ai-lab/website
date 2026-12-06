import * as THREE from "three";
import { coloredMesh, oval, surface, turn } from "./specimen-geometry.js";

export function addAlgalFrond(scene, x, y, z, width, depth, rise) {
  const edge = new THREE.Color(0x728854);
  const center = new THREE.Color(0x254c39);
  const stem = new THREE.MeshStandardMaterial({ color: 0x4d6540, roughness: 0.82 });
  const floor = (px, pz) => {
    const u = (px - x) / width;
    const v = (pz - z) / depth;
    return y + rise * (0.24 + 0.79 * Math.max(0, 1 - u * u - v * v) + 0.16 * u
      + 0.074 * Math.sin(u * 5.8 + v * 7.1));
  };
  const geometry = surface(13, 48, true, (t, u, position, color) => {
    const angle = u * turn;
    const r = (0.0005 + 0.9995 * t) * (1 + 0.09 * Math.sin(angle * 5) + 0.035 * Math.cos(angle * 9));
    const px = x + width * r * Math.cos(angle);
    const pz = z + depth * r * Math.sin(angle);
    position.set(px, floor(px, pz), pz);
    color.copy(center).lerp(edge, 0.22 + 0.59 * t + 0.11 * Math.cos(13 * angle + 2.8 * t) * t);
  });
  scene.add(
    coloredMesh([geometry], { side: THREE.DoubleSide, roughness: 0.75 }),
    oval(stem, [x - width * 0.31, y + rise * 0.29, z], [width * 0.31, rise * 0.60, depth * 0.23]),
  );
  return floor;
}

export function addSponge(scene, x, y, z, width, depth, rise) {
  const shadow = new THREE.Color(0x5f5357);
  const surfaceColor = new THREE.Color(0xa4847d);
  const floor = (px, pz) => {
    const u = (px - x) / width;
    const v = (pz - z) / depth;
    return y + rise * Math.sqrt(Math.max(0, 1 - u * u - v * v))
      * (0.94 + 0.06 * Math.sin(u * 9.3 + v * 3.2));
  };
  const geometry = surface(15, 46, true, (t, u, position, color) => {
    const angle = u * turn;
    const radius = 0.0005 + 0.9995 * Math.sin(t * Math.PI / 2);
    const px = x + width * radius * Math.cos(angle);
    const pz = z + depth * radius * Math.sin(angle);
    position.set(px, floor(px, pz), pz);
    const pores = Math.sin(t * 34 + angle * 7) * Math.sin(t * 44 - angle * 9);
    color.copy(shadow).lerp(surfaceColor, 0.64 - t * 0.23 + 0.18 * pores);
  });
  scene.add(coloredMesh([geometry], { side: THREE.DoubleSide, roughness: 0.91 }));
  return floor;
}
