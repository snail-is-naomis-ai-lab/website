import * as THREE from "three";
import { addModelLighting } from "../navigation/navigation.js";
import { fitSpecimen } from "../specimens/specimen-geometry.js";
import { animalModels } from "../specimens/specimens.js";

export function createResultViewer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  addModelLighting(scene);
  const camera = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 25);
  camera.position.set(0, 2.6, 5.3);
  camera.lookAt(0, 0, 0);
  let model = null;

  function render() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!model || !width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(1.40, 1.40 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  const observer = new ResizeObserver(render);
  observer.observe(canvas);

  function hide() {
    canvas.hidden = true;
    if (!model) return;
    scene.remove(model);
    model.traverse((object) => {
      object.geometry?.dispose();
      object.material?.dispose();
      if (object.isInstancedMesh) object.dispose();
    });
    model = null;
  }

  function show(species) {
    hide();
    model = fitSpecimen(animalModels[species](), 2.25).pivot;
    model.rotation.y = 0.32;
    scene.add(model);
    canvas.hidden = false;
    render();
  }

  return { show, hide };
}
