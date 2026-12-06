import * as THREE from "three";
import { coloredMesh, lerp, oval, smoothstep, surface, turn } from "../specimens/specimen-geometry.js";

function makeValve(top) {
  const outer = new THREE.Color(0x786f63);
  const limestone = new THREE.Color(0xc5b6a4);
  const nacre = new THREE.Color(0xe8dac9);
  const body = new THREE.Color(0xb5a898);
  const green = new THREE.Color(0x9dada1);
  const lip = new THREE.Color(0xd3c5af);

  function valveSurface(inside) {
    return surface(37, 96, true, (t, u, position, color) => {
      const angle = (inside ? u : 1 - u) * turn;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const flutes = 0.035 * Math.sin(angle * 7 + 0.9) + 0.019 * Math.cos(angle * 12 - 0.8);
      const outline = 1 + 0.089 * Math.sin(angle * 3 + 0.27) + flutes;
      const radius = 0.001 + 0.999 * t;
      const x = 0.645 * cos * radius * outline * (0.94 + 0.18 * sin);
      const z = 0.555 + 0.544 * sin * radius * outline + 0.074 * cos * radius ** 2;
      const rimY = radius ** 2.5 * (0.098 * Math.sin(angle + 1.2) + flutes * 0.69);
      const crease = Math.sin(48 * radius + 2.3 * Math.sin(angle * 4));
      const depth = inside ? (top ? 0.207 : 0.176) : (top ? 0.247 : 0.254);
      const relief = !inside ? crease * 0.009 * radius * Math.sin(Math.PI * radius) : 0;
      const y = rimY - depth * (1 - radius ** 1.74) + relief;
      position.set(x, y, z);

      if (inside) {
        const sheen = 0.13 + 0.13 * Math.sin(radius * 25 + angle * 3);
        color.copy(body).lerp(nacre, 0.65 + 0.21 * (1 - radius))
          .lerp(green, sheen).lerp(lip, smoothstep(radius, 0.85, 1) * 0.78);
      } else {
        color.copy(outer).lerp(limestone, 0.38 + 0.16 * crease + 0.10 * Math.cos(10 * angle + radius * 27))
          .lerp(green, 0.15 * smoothstep(radius, 0.56, 0.95))
          .lerp(lip, smoothstep(radius, 0.84, 1) * 0.78);
      }
    });
  }

  const shell = new THREE.Group();
  shell.add(
    coloredMesh([valveSurface(false)], { roughness: 0.70 }),
    coloredMesh([valveSurface(true)], { roughness: 0.33, metalness: 0.07 }),
  );
  return shell;
}

export function makeOyster() {
  const oyster = new THREE.Group();
  const base = makeValve(false);
  base.position.set(0, -0.33, -0.54);
  const lid = new THREE.Group();
  lid.position.set(0, -0.306, -0.548);
  const upperValve = makeValve(true);
  upperValve.scale.set(0.962, -1, 0.987);
  lid.add(upperValve);

  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.181, 38, 27), new THREE.MeshPhysicalMaterial({
    color: 0xf3e3d4, roughness: 0.23, metalness: 0.12,
    clearcoat: 0.68, clearcoatRoughness: 0.25, iridescence: 0.16,
  }));
  pearl.position.set(0.065, -0.325, 0.018);
  const ligament = oval(new THREE.MeshStandardMaterial({ color: 0xa99a84, roughness: 0.66 }),
    [0, -0.333, -0.506], [0.153, 0.049, 0.111]);
  oyster.add(base, lid, ligament, pearl);
  oyster.rotation.set(0.30, -0.17, -0.07);

  function react(opening) {
    lid.rotation.x = lerp(-0.035, -1.43, opening);
    oyster.position.y = 0.17 * (1 - opening);
    oyster.rotation.x = lerp(0.30, 0.12, opening);
  }

  react(0);
  return { model: oyster, react };
}
