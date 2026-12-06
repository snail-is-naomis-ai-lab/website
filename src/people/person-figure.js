import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { lerp, oval, path, surface } from "../specimens/specimen-geometry.js";
import { makePersonHead } from "./person-head.js";
import { defaultLook, personLooks } from "./person-looks.js";

const sole = new THREE.MeshStandardMaterial({ color: 0xc6b9ab, roughness: 0.67 });
const zipperPull = new THREE.MeshStandardMaterial({ color: 0xafa699, roughness: 0.53, metalness: 0.21 });
const torso = { height: 0.408, depth: 0.333, radius: 0.106, y: 0.680, z: 0.004 };

function fabric(color, roughness = 0.76) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function roundedBox(material, width, height, depth, radius, x, y, z) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 4, radius), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function cord(material, points, radius) {
  return new THREE.Mesh(new THREE.TubeGeometry(path(points), 18, radius, 9, false), material);
}

function addHood(toy, material) {
  toy.add(oval(material, [0, 0.83, -0.125], [0.24, 0.108, 0.125]));
  for (const side of [-1, 1]) {
    toy.add(cord(material, [[side * 0.15, 0.883, -0.055], [side * 0.14, 0.85, 0.142],
      [side * 0.069, 0.776, 0.170], [side * 0.016, 0.752, 0.183]], 0.039));
  }
}

function addShirtCollar(toy, collar) {
  const panel = new THREE.Shape();
  panel.moveTo(0.045, 0.080);
  panel.quadraticCurveTo(0.058, 0.139, 0.094, 0.132);
  panel.quadraticCurveTo(0.130, 0.128, 0.185, 0.052);
  panel.lineTo(0.156, -0.036);
  panel.quadraticCurveTo(0.151, -0.049, 0.140, -0.036);
  panel.lineTo(0.045, 0.080);
  const fold = new THREE.ExtrudeGeometry(panel, {
    depth: 0.014, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 8,
  });
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(fold, collar);
    lapel.position.set(0, 0.767, 0.170);
    lapel.rotation.x = -0.44;
    lapel.scale.x = side;
    toy.add(lapel);
  }
  toy.add(cord(collar, [[-0.105, 0.867, 0.115], [-0.133, 0.883, 0.017], [-0.092, 0.889, -0.080],
    [0, 0.890, -0.111], [0.092, 0.889, -0.080], [0.133, 0.883, 0.017], [0.105, 0.867, 0.115]], 0.026));
}

function addRugbyCollar(toy, top, collarColor) {
  const collar = fabric(collarColor);
  addShirtCollar(toy, collar);
  const facing = fabric(top.color.clone().multiplyScalar(1.25));
  const placket = roundedBox(facing, 0.061, 0.166, 0.033, 0.014, 0, 0.773, 0.164);
  placket.rotation.x = -0.23;
  toy.add(placket, oval(collar, [0, 0.823, 0.172], [0.015, 0.014, 0.008]));
}

function chestDepth(y) {
  const edge = Math.max(0, Math.abs(y - torso.y) - (torso.height / 2 - torso.radius));
  return torso.z + torso.depth / 2 - torso.radius + Math.sqrt(torso.radius ** 2 - edge ** 2);
}

function makeUndershirt(color, { hem, hemWidth, neckWidth }) {
  const front = surface(22, 18, false, (t, u, position) => {
    const across = 2 * u - 1;
    const x = across * lerp(hemWidth, neckWidth, t);
    const y = lerp(hem, 0.851, t) - 0.017 * t ** 3 * (1 - across ** 2);
    position.set(x, y, chestDepth(y) + 0.006);
  });
  return new THREE.Mesh(front, fabric(color));
}

function addOvershirt(toy, top, shade, undershirt) {
  const tee = makeUndershirt(undershirt, { hem: 0.673, hemWidth: 0.014, neckWidth: 0.104 });
  const matchingTrim = fabric(top.color.clone().multiplyScalar(1.24));
  toy.add(tee, roundedBox(matchingTrim, 0.096, 0.086, 0.029, 0.014, 0.124, 0.701, 0.161),
    cord(shade, [[0, 0.680, 0.181], [0, 0.594, 0.171], [0, 0.519, 0.146]], 0.009),
    oval(shade, [-0.020, 0.645, 0.171], [0.010, 0.010, 0.009]),
    oval(shade, [-0.020, 0.577, 0.171], [0.010, 0.010, 0.009]));
  addShirtCollar(toy, matchingTrim);
}

function addDressShirt(toy, top, skin) {
  const collar = fabric(top.color.clone().multiplyScalar(1.10));
  const facing = fabric(top.color.clone().multiplyScalar(0.90));
  const buttons = fabric(0xe7e5df, 0.49);
  const opening = surface(12, 10, false, (t, u, position) => {
    const y = lerp(0.780, 0.880, t);
    const x = (2 * u - 1) * lerp(0.006, 0.083, t);
    position.set(x, y, chestDepth(y) + 0.005);
  });
  const placket = surface(20, 4, false, (t, u, position) => {
    const y = lerp(0.521, 0.780, t);
    position.set((u - 0.5) * 0.044, y, chestDepth(y) + 0.006);
  });
  addShirtCollar(toy, collar);
  toy.add(new THREE.Mesh(opening, skin), new THREE.Mesh(placket, facing));
  for (const y of [0.758, 0.697, 0.636, 0.575, 0.531]) {
    toy.add(oval(buttons, [0, y, chestDepth(y) + 0.009], [0.009, 0.009, 0.005]));
  }

  const belt = fabric(0x50352b, 0.57);
  toy.add(roundedBox(belt, 0.414, 0.040, 0.289, 0.018, 0, 0.495, 0.004),
    roundedBox(zipperPull, 0.046, 0.025, 0.011, 0.005, 0, 0.495, 0.150));
}

function addCardigan(toy, top, undershirt) {
  const binding = fabric(top.color.clone().multiplyScalar(1.23));
  toy.add(makeUndershirt(undershirt, { hem: 0.520, hemWidth: 0.101, neckWidth: 0.112 }));
  for (const side of [-1, 1]) {
    toy.add(cord(binding, [
      [side * 0.117, 0.848, chestDepth(0.848)],
      [side * 0.108, 0.711, chestDepth(0.711) + 0.004],
      [side * 0.102, 0.524, chestDepth(0.524)],
    ], 0.013));
  }
  const chain = [[-0.084, 0.852], [-0.060, 0.817], [0, 0.770], [0.060, 0.817], [0.084, 0.852]]
    .map(([x, y]) => [x, y, chestDepth(y) + 0.015]);
  toy.add(cord(zipperPull, chain, 0.0045),
    roundedBox(zipperPull, 0.028, 0.030, 0.014, 0.006, 0, 0.766, chestDepth(0.766) + 0.015));
}

function addQuilting(toy, top, width) {
  const contrast = fabric(top.color.clone().multiplyScalar(1.075));
  for (let band = 0; band < 3; band++) {
    const outer = band === 1 ? width : width - 0.021;
    toy.add(roundedBox(band === 1 ? contrast : top, outer, 0.127, 0.376, 0.062, 0, 0.566 + band * 0.108, 0));
  }
}

function addZipper(toy, material, short, quilted) {
  const z = quilted ? 0.193 : 0.182;
  const end = short ? 0.686 : 0.509;
  toy.add(cord(material, [[0, 0.848, z - 0.015], [0, 0.79, z], [0, end, z]], 0.010),
    roundedBox(zipperPull, 0.025, 0.038, 0.017, 0.008, 0, 0.757, z + 0.008));
}

function addBackpack(toy, color) {
  const strap = fabric(color);
  toy.add(roundedBox(strap, 0.341, 0.328, 0.184, 0.060, 0, 0.688, -0.172));
  for (const side of [-1, 1]) {
    toy.add(cord(strap, [[side * 0.130, 0.827, -0.175], [side * 0.170, 0.871, -0.041],
      [side * 0.172, 0.79, 0.168], [side * 0.181, 0.562, 0.176]], 0.026));
  }
}

function addCrossbody(toy, color, shoulderX = 0.138) {
  const strap = fabric(color);
  const shoulderBack = [shoulderX + 0.034, 0.856, -0.075];
  const pouch = roundedBox(strap, 0.142, 0.186, 0.086, 0.040, -0.247, 0.496, 0.134);
  pouch.rotation.z = -0.17;
  toy.add(pouch,
    cord(strap, [shoulderBack, [shoulderX, 0.825, 0.171],
      [-0.008, 0.720, 0.186], [-0.231, 0.544, 0.136]], 0.025),
    cord(strap, [[-0.247, 0.546, 0.135], [-0.232, 0.567, -0.128], [-0.012, 0.721, -0.179],
      shoulderBack], 0.025));
}

function addShoulderSweater(toy, color) {
  const wool = fabric(color);
  for (const side of [-1, 1]) {
    const fold = oval(wool, [side * 0.151, 0.838, -0.060], [0.174, 0.069, 0.157]);
    fold.rotation.z = side * -0.25;
    toy.add(fold, cord(wool, [[side * 0.217, 0.848, -0.066], [side * 0.172, 0.819, 0.144],
      [-side * 0.016, 0.740, 0.205], [-side * 0.085, 0.567 + side * 0.032, 0.197]], 0.047));
  }
  const knot = oval(wool, [0.010, 0.735, 0.210], [0.076, 0.045, 0.038]);
  knot.rotation.z = -0.29;
  toy.add(knot);
}

function addWaistLayer(toy, color) {
  const fleece = fabric(color);
  const trim = fabric(fleece.color.clone().multiplyScalar(1.15));
  const hem = roundedBox(fleece, 0.503, 0.103, 0.369, 0.046, 0, 0.500, 0);
  const drape = roundedBox(fleece, 0.185, 0.238, 0.088, 0.036, -0.202, 0.395, 0.108);
  drape.rotation.z = -0.16;
  toy.add(hem, drape, oval(trim, [-0.073, 0.509, 0.195], [0.073, 0.041, 0.032]),
    cord(fleece, [[-0.084, 0.511, 0.192], [0.012, 0.457, 0.188], [0.054, 0.383, 0.166]], 0.036));
}

function addKnit(toy, top) {
  const thread = fabric(top.color.clone().multiplyScalar(1.32));
  for (let strand = -5; strand <= 5; strand++) {
    const x = strand * 0.027;
    toy.add(cord(thread, [[x, 0.821 - Math.abs(x) * 0.10, 0.167], [x + 0.005, 0.674, 0.172],
      [x - 0.004, 0.527, 0.164]], 0.005));
  }
}

function addArms(toy, clothes, top, hood, skin, shade) {
  for (const side of [-1, 1]) {
    if (clothes.pose === "hands-on-hips") {
      toy.add(cord(top, [[side * 0.221, 0.812, 0], [side * 0.337, 0.712, 0.021],
        [side * 0.339, 0.634, 0.063], [side * 0.244, 0.577, 0.134]], 0.066),
      oval(skin, [side * 0.235, 0.563, 0.149], [0.054, 0.058, 0.041]));
      continue;
    }

    const sleeveMaterial = clothes.style === "vest" ? hood : top;
    const arm = new THREE.Group();
    arm.position.set(side * 0.235, 0.805, 0.008);
    arm.rotation.set(-0.10, 0, side * 0.17);
    if (clothes.style === "tee" || clothes.style === "blouse") {
      const sleeve = clothes.style === "blouse"
        ? oval(top, [0, -0.056, 0], [0.093, 0.102, 0.086])
        : roundedBox(top, 0.159, 0.161, 0.162, 0.060, 0, -0.062, 0);
      arm.add(sleeve,
        roundedBox(skin, 0.113, 0.181, 0.112, 0.044, 0, -0.205, 0.005));
    } else {
      arm.add(roundedBox(sleeveMaterial, 0.145, 0.306, 0.159, 0.063, 0, -0.131, 0));
      if (clothes.style === "puffer") {
        arm.add(roundedBox(shade, 0.149, 0.072, 0.162, 0.034, 0, -0.198, 0));
      } else if (clothes.style === "dress shirt") {
        arm.add(roundedBox(top, 0.149, 0.050, 0.161, 0.022, 0, -0.269, 0));
      }
    }
    arm.add(oval(skin, [0, -0.307, 0.014], [0.056, 0.069, 0.056]));
    toy.add(arm);
  }
}

export function makePersonFigure(person) {
  const { face, hair, clothes } = personLooks[person] ?? defaultLook;
  const toy = new THREE.Group();
  toy.name = person;
  const skin = fabric(face.skin, 0.51);
  const top = fabric(clothes.top);
  const shade = fabric(top.color.clone().multiplyScalar(0.71));
  const hood = clothes.hood ? fabric(clothes.hood) : top;
  const pants = fabric(clothes.pants);
  const shoe = fabric(clothes.shoes, 0.62);
  const quilted = clothes.style === "vest" || clothes.style === "puffer";
  const head = makePersonHead(face, hair, skin);
  head.position.set(0, 1.239, 0.011);
  toy.add(head,
    roundedBox(skin, 0.179, 0.144, 0.178, 0.068, 0, 0.898, 0.002),
    roundedBox(top, quilted ? 0.505 : 0.487, torso.height, torso.depth, torso.radius, 0, torso.y, torso.z));

  switch (clothes.style) {
    case "knit":
      addKnit(toy, top);
      break;
    case "mock neck":
      toy.add(roundedBox(top, 0.230, 0.100, 0.226, 0.043, 0, 0.883, 0.007));
      break;
    case "rugby shirt":
      addRugbyCollar(toy, top, clothes.collar);
      break;
    case "overshirt":
      addOvershirt(toy, top, shade, clothes.undershirt);
      break;
    case "dress shirt":
      addDressShirt(toy, top, skin);
      break;
    case "cardigan":
      addCardigan(toy, top, clothes.undershirt);
      break;
    case "blouse":
      toy.add(cord(shade, [[-0.148, 0.850, 0.138], [-0.091, 0.815, 0.163],
        [0, 0.791, 0.169], [0.091, 0.815, 0.163], [0.148, 0.850, 0.138]], 0.012));
      break;
    case "fleece":
      toy.add(roundedBox(top, 0.214, 0.079, 0.217, 0.033, 0, 0.875, 0.009));
      addZipper(toy, shade, true, false);
      break;
    case "puffer":
    case "vest":
      addQuilting(toy, top, 0.511);
      addZipper(toy, shade, false, true);
      break;
    case "hoodie":
      addZipper(toy, shade, false, false);
      break;
    default:
      toy.add(cord(shade, [[-0.104, 0.858, 0.153], [0, 0.828, 0.170], [0.104, 0.858, 0.153]], 0.013));
  }

  if (clothes.hood) addHood(toy, hood);
  if (clothes.backpack) addBackpack(toy, clothes.backpack);
  if (clothes.shoulders) addShoulderSweater(toy, clothes.shoulders);
  if (clothes.waist) addWaistLayer(toy, clothes.waist);
  if (clothes.crossbody) addCrossbody(toy, clothes.crossbody, clothes.crossbodyShoulderX);

  addArms(toy, clothes, top, hood, skin, shade);
  for (const side of [-1, 1]) {
    toy.add(
      roundedBox(pants, 0.173, 0.294, 0.217, 0.060, side * 0.108, 0.382, 0),
      roundedBox(shoe, 0.196, 0.106, 0.289, 0.043, side * 0.113, 0.230, 0.042),
      roundedBox(sole, 0.201, 0.028, 0.294, 0.013, side * 0.113, 0.177, 0.042),
    );
  }
  return toy;
}
