import * as THREE from "three";
import { addAlgalFrond, addSponge } from "../specimens/grazing-surfaces.js";
import { makeLongfinSquid } from "../specimens/longfin-squid.js";
import { makeGardenSnailShell } from "./shell.js";
import { coloredMesh, lerp, oval, path, smoothstep, surface, sweep, turn } from "../specimens/specimen-geometry.js";
import { addMovingSpecimen } from "../specimens/specimen-motion.js";

function lathe(profile, material, segments = 48) {
  const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
  return new THREE.Mesh(new THREE.LatheGeometry(points, segments), material);
}

function glaze(color, roughness = 0.48) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

export function makeBlogMarker() {
  const group = new THREE.Group();
  const { model: squid, inkOrigin } = makeLongfinSquid();
  squid.position.set(-0.33, 0.068, 0.012);
  squid.rotation.set(0.03, 0.17, 0.34);
  squid.scale.setScalar(0.74);
  squid.updateMatrix();
  inkOrigin.applyMatrix4(squid.matrix);
  group.add(squid);

  const bottle = new THREE.Group();
  const blue = glaze(0x57808a, 0.32);
  const ink = glaze(0x353449, 0.31);
  const label = glaze(0xd6bea5);
  const cork = glaze(0xc38c63, 0.82);
  bottle.add(
    lathe([[0, 0], [0.166, 0], [0.211, 0.027], [0.219, 0.087], [0.217, 0.205],
      [0.19, 0.283], [0.104, 0.32], [0.1, 0.399], [0.118, 0.4], [0.118, 0.445], [0, 0.445]], blue),
    lathe([[0.207, 0.056], [0.221, 0.084], [0.22, 0.197], [0.206, 0.221]], ink),
    lathe([[0.222, 0.139], [0.222, 0.186], [0.218, 0.207]], label),
    lathe([[0, 0.431], [0.079, 0.431], [0.083, 0.51], [0.069, 0.53], [0, 0.53]], cork),
  );
  bottle.position.set(0.436, -0.6, 0.116);
  group.add(bottle, makeQuill());
  return { model: group, inkOrigin };
}

function makeQuill() {
  const quill = new THREE.Group();
  const ivory = new THREE.Color(0xffefd4);
  const shade = new THREE.Color(0xcab79f);
  const color = new THREE.Color();
  const positions = [];
  const colors = [];
  const indices = [];
  const rows = 25;
  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const x = 0.05 + 0.355 * t - 0.136 * t * t;
    const width = (0.008 + 0.153 * Math.sin(Math.PI * t) ** 0.78)
      * (0.9 + 0.095 * Math.cos(t * 41));
    for (const side of [-1, 0, 1]) {
      const scale = side < 0 ? 1.12 : 0.72;
      positions.push(x + width * side * scale, t * 0.79, width * (1 - Math.abs(side)) * 0.31);
      color.copy(shade).lerp(ivory, 0.47 + (side === 0 ? 0.23 : 0.2 * Math.cos(t * 69 + side)));
      colors.push(color.r, color.g, color.b);
    }
    if (row > 0) {
      const a = (row - 1) * 3;
      const b = a + 3;
      indices.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const shaft = sweep(path([[-0.038, -0.235, 0], [0.05, 0, 0.008], [0.173, 0.375, 0.037], [0.27, 0.79, 0]]),
    (t) => lerp(0.022, 0.006, t), (t, angle, tint) => tint.copy(ivory));
  quill.add(coloredMesh([geometry], { side: THREE.DoubleSide }), coloredMesh([shaft]));
  quill.position.set(0.418, -0.203, -0.015);
  return quill;
}

export function makeAboutSnail() {
  const snail = new THREE.Group();
  const skin = new THREE.Color(0xa59071);
  const pale = new THREE.Color(0xd6c3a2);
  const dark = glaze(0x3c302a, 0.38);
  const softBody = new THREE.Group();
  const body = surface(55, 33, true, (t, u, position, color) => {
    const angle = u * turn;
    const cross = Math.max(0.001, Math.sin(Math.PI * t)) ** 0.51;
    const head = Math.exp(-((t - 0.84) ** 2) / 0.018);
    const dorsum = Math.cos(angle);
    const sole = 0.067 + 0.098 * head;
    position.set(lerp(-0.67, 0.61, t), -0.109 + 0.141 * head + cross * sole * dorsum,
      Math.sin(angle) * cross * (0.165 + 0.033 * head));
    const grain = 0.04 * Math.sin(t * 56 + angle * 8) * Math.sin(t * 24 - angle * 7);
    color.copy(skin).lerp(pale, 0.20 + 0.49 * (1 - smoothstep(dorsum, -0.43, 0.80)) + grain);
  });
  softBody.add(coloredMesh([body], { roughness: 0.58 }));

  const paintTentacle = (t, angle, color) => color.copy(skin).lerp(pale, 0.36 - 0.19 * t + 0.09 * Math.sin(angle));
  const feelers = [];
  for (const side of [-1, 1]) {
    const stalk = new THREE.Group();
    stalk.position.set(0.438, 0.112, side * 0.091);
    const eyeStalk = sweep(path([[0, 0, 0], [0.042, 0.104, side * 0.027],
      [0.098, 0.208, side * 0.074], [0.129, 0.269, side * 0.113]]),
    (t) => lerp(0.029, 0.013, t ** 0.62), paintTentacle, { rows: 31, sides: 14 });
    const lower = sweep(path([[0.031, -0.039, side * 0.014], [0.11, -0.026, side * 0.041],
      [0.166, -0.006, side * 0.083]]), (t) => lerp(0.021, 0.004, t), paintTentacle);
    stalk.add(
      coloredMesh([eyeStalk, lower], { roughness: 0.52 }),
      oval(dark, [0.128, 0.266, side * 0.112], [0.022, 0.028, 0.023]),
    );
    feelers.push(stalk);
    softBody.add(stalk);
  }
  snail.add(makeGardenSnailShell(), softBody);
  snail.rotation.y = -0.19;

  function react(amount) {
    const withdrawal = smoothstep(amount, 0.16, 1);
    const stalks = smoothstep(amount, 0, 0.57);
    for (const feeler of feelers) {
      feeler.scale.set(lerp(1, 0.15, stalks), lerp(1, 0.09, stalks), lerp(1, 0.26, stalks));
    }
    softBody.position.set(lerp(0.064, 0.035, withdrawal), lerp(-0.245, -0.139, withdrawal), 0.019);
    softBody.scale.set(lerp(1, 0.065, withdrawal), lerp(1, 0.21, withdrawal), lerp(1, 0.18, withdrawal));
    softBody.visible = withdrawal < 0.996;
  }

  react(0);
  return { model: snail, react };
}

function makeBowlRipples(waterline) {
  const group = new THREE.Group();
  const ringGeometry = new THREE.RingGeometry(0.92, 1, 56);
  const rings = Array.from({ length: 3 }, (_, i) => {
    const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({
      color: 0xbbe1d5, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    ring.position.set(-0.028, waterline + 0.004 + i * 0.001, 0.027);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.setScalar(0);
    ring.renderOrder = 3;
    return ring;
  });
  const bubbleGeometry = new THREE.SphereGeometry(1, 12, 8);
  const bubbleMaterial = new THREE.MeshStandardMaterial({
    color: 0xb3e4d6, emissive: 0x476e66, emissiveIntensity: 0.28, roughness: 0.24,
    transparent: true, opacity: 0.64, depthWrite: false,
  });
  const bubbles = Array.from({ length: 6 }, () => {
    const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
    bubble.scale.setScalar(0);
    bubble.renderOrder = 3;
    return bubble;
  });
  group.add(...rings, ...bubbles);
  group.visible = false;

  function update(time, strength) {
    group.visible = strength > 0.005;
    if (!group.visible) return;
    for (let i = 0; i < rings.length; i++) {
      const phase = (time * 0.61 + i / rings.length) % 1;
      rings[i].scale.setScalar(lerp(0.065, 0.58, phase));
      rings[i].material.opacity = strength * 0.53 * Math.sin(Math.PI * phase) ** 1.3;
    }
    for (let i = 0; i < bubbles.length; i++) {
      const phase = (time * (0.49 + i * 0.018) + i / bubbles.length) % 1;
      bubbles[i].position.set(-0.14 + 0.081 * i + 0.049 * Math.sin(time * 3.1 + i),
        lerp(-0.31, waterline - 0.015, phase), 0.25 + 0.047 * Math.cos(time * 2.7 + i * 2.3));
      const fade = Math.min(1, phase * 9, (1 - phase) * 8);
      bubbles[i].scale.setScalar((0.023 + 0.006 * Math.sin(i * 2.9)) * strength * fade);
    }
  }
  return { group, update };
}

function makeElegansDish() {
  const dish = new THREE.Group();
  dish.name = "C. elegans culture dish";
  const agarHeight = 0.017;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.264, 0.015, 10, 48), glaze(0xb4cfbf, 0.31));
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.272, 0.256, 0.045, 48), glaze(0x7f9c95, 0.38),
  );
  const agar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.248, 0.248, 0.016, 48), glaze(0x594442, 0.57),
  );
  base.position.y = -0.017;
  agar.position.y = agarHeight - 0.008;
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.024;
  dish.add(base, agar, rim);

  const update = addMovingSpecimen(dish, "elegans", {
    center: [0, 0, 0], range: [0.011, 0.012], span: 0.416, period: 16,
    phase: 0.1, heading: 0.16, floor: () => agarHeight,
  });
  dish.position.set(0.445, -0.25, 0.46);
  dish.rotation.set(1.07, 0, -0.12);
  return { dish, update };
}

export function makePeopleBowl() {
  const model = new THREE.Group();
  const turntable = new THREE.Group();
  const bowl = new THREE.Group();
  const { dish, update: updateWorm } = makeElegansDish();
  turntable.position.x = -0.28;
  turntable.scale.setScalar(0.84);
  turntable.add(bowl);
  model.add(turntable, dish);

  const waterline = 0.227;
  const sandHeight = -0.462;
  const profile = [
    [0, -0.59], [0.32, -0.59], [0.43, -0.557], [0.56, -0.468], [0.665, -0.313],
    [0.728, -0.128], [0.733, 0.05], [0.694, 0.215], [0.622, 0.346], [0.52, 0.463],
    [0.471, 0.544], [0.489, 0.581], [0.508, 0.598],
  ];
  const waterProfile = profile.slice(0, 8).map(([radius, y]) => [Math.max(0, radius - 0.028), y + 0.012]);
  const roundProfile = (points) => new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)))
    .getPoints(72).map(({ x, y }) => [Math.max(0, x), y]);
  const water = lathe(roundProfile(waterProfile), new THREE.MeshBasicMaterial({
    color: 0x439f9b, side: THREE.BackSide, transparent: true, opacity: 0.55, depthWrite: false,
  }), 96);
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(0.662, 60),
    new THREE.MeshBasicMaterial({
      color: 0x8ed4c4, transparent: true, opacity: 0.23, side: THREE.DoubleSide, depthWrite: false,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = waterline;
  surface.renderOrder = 2;

  const glass = lathe(roundProfile(profile), new THREE.ShaderMaterial({
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
    transparent: true,
    depthWrite: false,
  }), 96);
  glass.renderOrder = 4;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.029, 12, 60), glaze(0xa6d8ca, 0.27));
  lip.rotation.x = -Math.PI / 2;
  lip.position.y = 0.596;
  const sand = lathe([[0, -0.572], [0.326, -0.572], [0.432, -0.515], [0.53, sandHeight], [0, sandHeight]], glaze(0x9b997a));
  bowl.add(sand, water, surface, glass, lip);

  const frond = addAlgalFrond(bowl, -0.23, sandHeight, -0.30, 0.163, 0.125, 0.081);
  const sponge = addSponge(bowl, 0.045, sandHeight, 0.379, 0.137, 0.117, 0.065);

  const ripples = makeBowlRipples(waterline);
  bowl.add(ripples.group);

  const residents = [
    ["common-octopus", {
      center: [-0.31, 0, -0.015], range: [0.065, 0.05], span: 0.318, period: 19,
      phase: 2.69, heading: 0.28, floor: () => sandHeight,
    }],
    ["blue-dragon", {
      center: [0.11, 0, 0.305], range: [0.116, 0.082], span: 0.294, period: 24,
      phase: 1.73, heading: 0.35, waterline,
    }],
    ["dumbo-octopus", {
      center: [0.267, 0.035, -0.269], range: [0.087, 0.073], span: 0.259, period: 17, phase: 5.17,
    }],
    ["lantern-squid", {
      center: [-0.265, 0.083, -0.245], range: [0.115, 0.077], span: 0.279, period: 12, phase: 2.28,
    }],
    ["leaf-sheep", {
      center: [-0.23, 0, -0.30], range: [0.031, 0.023], span: 0.234, period: 20,
      phase: 5.02, floor: frond,
    }],
    ["cone-snail", {
      center: [-0.205, 0, 0.258], range: [0.044, 0.029], span: 0.254, period: 24,
      phase: 4.18, floor: () => sandHeight,
    }],
    ["sea-bunny", {
      center: [0.045, 0, 0.379], range: [0.029, 0.017], span: 0.229, period: 20,
      phase: 4.70, floor: sponge,
    }],
    ["chambered-nautilus", {
      center: [0.253, -0.192, 0.055], range: [0.084, 0.113], span: 0.312, period: 18, phase: 2.94,
    }],
  ];
  const updates = residents.map(([species, path]) => addMovingSpecimen(bowl, species, path));
  updates.push(updateWorm);
  let strength = 0;
  let time = 0;

  function react(amount) {
    strength = amount;
    bowl.rotation.set(0.20 * amount, 0, -0.072 * amount);
    ripples.update(time, strength);
  }

  function animate(seconds) {
    time = seconds;
    for (const update of updates) update(time);
    ripples.update(time, strength);
  }
  return { model, turntable, animate, react };
}

const glassVertex = `
  varying vec3 glassNormal;
  varying vec3 glassView;

  void main() {
    glassNormal = normalMatrix * normal;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    glassView = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }
`;

const glassFragment = `
  varying vec3 glassNormal;
  varying vec3 glassView;

  void main() {
    vec3 normal = normalize(glassNormal);
    float fresnel = pow(clamp(1.0 - dot(normal, normalize(glassView)), 0.0, 1.0), 2.55);
    float glint = (normal.x + 0.63) * 11.0;
    gl_FragColor = vec4(0.42, 0.79, 0.75, 0.028 + 0.59 * fresnel + 0.16 * exp(-glint * glint));
    #include <colorspace_fragment>
  }
`;
