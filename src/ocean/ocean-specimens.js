import { addAlgalFrond, addSponge } from "../specimens/grazing-surfaces.js";
import { sandClearing, seabedHeight } from "./habitat.js";
import { addMovingSpecimen } from "../specimens/specimen-motion.js";
import { surfaceHeight } from "./world.js";

export function addOceanSpecimens(scene) {
  const spongeX = -1.83;
  const spongeZ = 1.93;
  const sponge = addSponge(scene, spongeX, seabedHeight(spongeX, spongeZ) - 0.055,
    spongeZ, 0.94, 0.68, 0.26);
  const frondX = 2.73;
  const frondZ = 0.68;
  const frond = addAlgalFrond(scene, frondX, seabedHeight(frondX, frondZ),
    frondZ, 0.89, 0.63, 0.31);

  const specimens = [
    // Shallow sand, including the open patch near the center of the view.
    ["common-octopus", {
      center: [sandClearing.x, 0, sandClearing.z], range: [0.59, 0.37], span: 2.44, period: 40, phase: 2.82,
      heading: 0.31, floor: seabedHeight, shadow: true, miniature: false,
    }],
    ["cone-snail", {
      center: [1.17, 0, 1.72], range: [0.43, 0.31], span: 1.05, period: 64, phase: 4.47,
      floor: seabedHeight, shadow: true,
    }],
    ["sea-bunny", {
      center: [spongeX, 0, spongeZ], range: [0.27, 0.14], span: 0.92, period: 48, phase: 4.67,
      floor: sponge,
    }],
    ["leaf-sheep", {
      center: [frondX, 0, frondZ], range: [0.23, 0.14], span: 0.84, period: 49, phase: 3.9,
      floor: frond,
    }],
    // The swimmers have separate paths through the water and different stroke cycles.
    ["dumbo-octopus", {
      center: [1.81, 1.69, -7.81], range: [1.82, 1.24], span: 1.72, period: 34, phase: 5.45,
      miniature: false,
    }],
    ["lantern-squid", {
      center: [-0.84, 3.92, -4.73], range: [3.25, 1.47], span: 1.81, period: 26, phase: 2.30,
    }],
    ["chambered-nautilus", {
      center: [-1.52, 2.21, -5.79], range: [2.15, 1.45], span: 1.60, period: 39, phase: 3.39,
    }],
    ["blue-dragon", {
      center: [1.22, 0, -7.17], range: [3.05, 1.55], span: 1.82, period: 66, phase: 1.82,
      heading: 0.39, waterline: surfaceHeight, miniature: false,
    }],
  ];
  const updateSpecimens = specimens.map(([species, path]) => addMovingSpecimen(scene, species, path));
  return (time) => {
    for (const update of updateSpecimens) update(time);
  };
}
