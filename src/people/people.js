import * as THREE from "three";
import { enableDragRotation } from "./drag-rotation.js";
import { addModelLighting } from "../navigation/navigation.js";
import { makePersonFigure } from "./person-figure.js";
import { fitSpecimen } from "../specimens/specimen-geometry.js";
import { animalModels } from "../specimens/specimens.js";

const status = document.querySelector("#model-status");
const cards = [...document.querySelectorAll(".person-card")];

const presentations = {
  "common-octopus": { span: 1.82, radius: 0.94, depth: 0.32, gap: 0, yaw: 0.50 },
  "lantern-squid": { span: 1.46, radius: 0.61, depth: 0.21, gap: 0.12, yaw: -0.24 },
  "dumbo-octopus": { span: 1.56, radius: 0.79, depth: 0.25, gap: 0.14, yaw: 0.18 },
  "blue-dragon": { span: 1.78, radius: 0.89, depth: 0.26, gap: 0.08, yaw: 0.39 },
  "chambered-nautilus": { span: 1.64, radius: 0.82, depth: 0.23, gap: 0.09, yaw: -0.37 },
  "sea-bunny": { span: 1.61, radius: 0.84, depth: 0.30, gap: 0, yaw: -0.57 },
  "leaf-sheep": { span: 1.62, radius: 0.85, depth: 0.30, gap: 0, yaw: -0.69 },
  "cone-snail": { span: 1.67, radius: 0.86, depth: 0.30, gap: 0, yaw: -0.28 },
  "elegans": { span: 1.71, radius: 0.89, depth: 0.33, gap: 0, yaw: 0.12 },
};

function pedestal(x, radius, depth) {
  const slab = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius + 0.042, depth, 64),
    new THREE.MeshStandardMaterial({ color: 0x254956, metalness: 0.14, roughness: 0.53 }),
  );
  slab.position.set(x, depth / 2, 0);
  return slab;
}

function makePair(card) {
  const animal = card.dataset.animal;
  const { span, radius, depth, gap, yaw } = presentations[animal];
  const scene = new THREE.Scene();
  addModelLighting(scene);
  const fill = new THREE.DirectionalLight(0x91d9e0, 0.72);
  fill.position.set(2.4, 2.6, -3);
  scene.add(fill, pedestal(-0.82, 0.54, 0.16), pedestal(0.87, radius, depth));

  const portrait = makePersonFigure(card.dataset.person);
  portrait.position.x = -0.82;
  portrait.rotation.y = 0.2;

  const { pivot: specimen, height } = fitSpecimen(animalModels[animal](), span);
  specimen.position.set(0.87, depth + gap + height / 2, 0);
  specimen.rotation.y = yaw;
  scene.add(portrait, specimen);

  return { scene, portrait, specimen };
}

function frameCamera(camera, aspect, halfHeight) {
  camera.left = -halfHeight * aspect;
  camera.right = halfHeight * aspect;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
}

async function startPeople() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.setClearAlpha(0);

  const source = renderer.domElement;
  const camera = new THREE.OrthographicCamera(-2, 2, 1.1, -1.1, 0.1, 60);
  camera.position.set(0, 3.26, 8.3);
  camera.lookAt(0, 0.79, 0);
  const pairs = new Map();
  const pending = new Set();
  let frame = null;
  let renderWidth = 0;
  let renderHeight = 0;

  function render(pair) {
    const { view, context } = pair;
    const width = view.clientWidth;
    const height = view.clientHeight;
    if (!width || !height) return;
    if (width !== renderWidth || height !== renderHeight) {
      renderer.setSize(width, height, false);
      renderWidth = width;
      renderHeight = height;
    }
    const aspect = width / height;
    frameCamera(camera, aspect, Math.max(1.10, 2.0 / aspect));
    const { scene } = (pair.models ??= makePair(pair.card));
    renderer.render(scene, camera);

    const { canvas } = context;
    if (canvas.width !== source.width || canvas.height !== source.height) {
      canvas.width = source.width;
      canvas.height = source.height;
    }
    // Copy the shared WebGL buffer while its rendered pixels are available.
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0);
    pair.width = width;
    pair.height = height;
  }

  function requestRender(pair) {
    pending.add(pair);
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      for (const pair of pending) render(pair);
      pending.clear();
    });
  }

  for (const card of cards) {
    const view = card.querySelector(".person-view");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not create a model card canvas");
    const pair = { card, view, context, models: null, width: 0, height: 0 };
    pairs.set(view, pair);
    canvas.setAttribute("aria-hidden", "true");
    view.append(canvas);
    view.hidden = false;
    enableDragRotation(view, (angle) => {
      const { portrait, specimen } = (pair.models ??= makePair(card));
      portrait.rotation.y += angle;
      specimen.rotation.y += angle;
      requestRender(pair);
    });
  }

  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const pair = pairs.get(target);
      if (target.clientWidth !== pair.width || target.clientHeight !== pair.height) {
        requestRender(pair);
      }
    }
  });
  const openingOrder = [...pairs.values()].map((pair) => {
    const rect = pair.view.getBoundingClientRect();
    return { pair, visible: rect.bottom > 0 && rect.top < window.innerHeight };
  }).sort((a, b) => Number(b.visible) - Number(a.visible));

  for (const { pair, visible } of openingOrder) {
    // Give the page a chance to paint between cards outside the opening view.
    if (!visible) await new Promise((resolve) => setTimeout(resolve, 0));
    render(pair);
    observer.observe(pair.view);
  }
}

startPeople().catch((error) => {
  console.error("Could not render the People page models", error);
  for (const view of document.querySelectorAll(".person-view")) view.hidden = true;
  status.hidden = false;
});
