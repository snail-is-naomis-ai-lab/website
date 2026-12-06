import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { addHabitat, seabedHeight } from "./habitat.js";
import { createNavigation } from "../navigation/navigation.js";
import { addOceanSpecimens } from "./ocean-specimens.js";
import { addQuizEntrance } from "./quiz-entrance.js";
import { addWater } from "./water.js";
import { addWorld, surfaceHeight } from "./world.js";

const stage = document.querySelector("#stage");
const canvas = document.querySelector("#ocean");
const status = document.querySelector("#stage-status");

function startOcean() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.autoClear = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  const time = { value: 0 };
  const viewportHeight = { value: 1 };
  const viewAspect = { value: 1 };
  addWorld(scene, time, viewAspect);
  addLighting(scene);
  const crabPerches = addHabitat(scene, time);
  addWater(scene, time, viewportHeight);
  const updateSpecimens = addOceanSpecimens(scene);
  const quizEntrance = addQuizEntrance(scene, canvas, document.querySelector("#hermit-crab-link"), crabPerches);
  const navigation = createNavigation();

  const camera = new THREE.PerspectiveCamera(46, 1, 0.15, 115);
  camera.position.set(2.8, 4.75, 14.25);
  const viewCamera = camera.clone();
  const controls = new OrbitControls(camera, canvas);
  canvas.style.removeProperty("cursor");
  controls.target.set(0, 1.73, -4.0);
  controls.cursor.copy(controls.target);
  controls.maxTargetRadius = 6.4;
  controls.minDistance = 7.8;
  controls.maxDistance = controls.getDistance();
  controls.zoomToCursor = true;
  controls.zoomSpeed = 0.83;
  controls.panSpeed = 0.55;
  controls.enableDamping = true;
  controls.dampingFactor = 0.11;
  controls.minAzimuthAngle = -0.52;
  controls.maxAzimuthAngle = 0.63;
  controls.minPolarAngle = 1.13;
  controls.maxPolarAngle = 1.49;
  controls.rotateSpeed = 0.37;
  controls.update();
  controls.saveState();

  const overviewThreshold = controls.maxDistance - 0.001;
  let leftOverview = false;
  let needsRender = true;
  let priorFrame;
  const viewport = new THREE.Vector2();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function resize() {
    const bounds = stage.getBoundingClientRect();
    const { width, height } = bounds;
    const aspect = width / Math.max(height, 1);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.clamp(46 + (1 - aspect) * 20, 44, 59);
    camera.updateProjectionMatrix();
    viewCamera.copy(camera, false);
    renderer.setSize(width, height, false);
    viewport.set(width, height);
    viewportHeight.value = height * renderer.getPixelRatio();
    viewAspect.value = aspect;
    quizEntrance.resize(aspect);
    navigation.resize(bounds, renderer.getPixelRatio());
    needsRender = true;
  }

  function render() {
    renderer.clear();
    const { x, y, z } = camera.position;
    const eyeHeight = THREE.MathUtils.clamp(y, seabedHeight(x, z) + 0.68, surfaceHeight - 0.38);
    // Keep the rendered eye underwater without shifting the orbit's aim.
    viewCamera.position.set(x, eyeHeight, z);
    viewCamera.quaternion.copy(camera.quaternion);
    renderer.render(scene, viewCamera);
    quizEntrance.project(viewCamera, viewport.x, viewport.y);
    renderer.clearDepth();
    renderer.render(navigation.scene, navigation.camera);
  }

  function syncView() {
    camera.updateMatrixWorld();
    const distance = controls.getDistance();
    if (distance < overviewThreshold) leftOverview = true;
    const zoomed = distance < controls.maxDistance - 0.05;
    if (stage.hasAttribute("data-zoomed") !== zoomed) {
      stage.toggleAttribute("data-zoomed", zoomed);
      navigation.resize(stage.getBoundingClientRect(), renderer.getPixelRatio());
    }
    needsRender = true;
  }

  function restoreOverview() {
    // Clear damping while keeping an active pinch gesture intact.
    controls.enableDamping = false;
    controls.update();
    camera.position.copy(controls.position0);
    controls.target.copy(controls.target0);
    controls.enableDamping = true;
    controls.update();
    leftOverview = false;
    needsRender = true;
  }

  const arrowAngles = {
    ArrowLeft: [-0.11, 0],
    ArrowRight: [0.11, 0],
    ArrowUp: [0, -0.085],
    ArrowDown: [0, 0.085],
  };
  const orbit = new THREE.Spherical();
  const offset = new THREE.Vector3();

  canvas.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey) return;
    if (event.key === "+" || event.key === "=" || event.key === "-") {
      event.preventDefault();
      if (event.key === "-") controls.dollyOut(0.78);
      else controls.dollyIn(0.78);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      restoreOverview();
      return;
    }
    if (!Object.hasOwn(arrowAngles, event.key)) return;
    event.preventDefault();
    const [azimuth, polar] = arrowAngles[event.key];
    orbit.setFromVector3(offset.copy(camera.position).sub(controls.target));
    orbit.theta = THREE.MathUtils.clamp(
      orbit.theta + azimuth, controls.minAzimuthAngle, controls.maxAzimuthAngle,
    );
    orbit.phi = THREE.MathUtils.clamp(
      orbit.phi + polar, controls.minPolarAngle, controls.maxPolarAngle,
    );
    camera.position.copy(offset.setFromSpherical(orbit).add(controls.target));
    controls.update();
    needsRender = true;
  });

  controls.addEventListener("change", syncView);

  stage.dataset.ready = "";
  resize();
  navigation.update(time.value, 0, !reducedMotion.matches);
  quizEntrance.update(0, !reducedMotion.matches);
  render();
  status.hidden = true;
  syncView();
  new ResizeObserver(resize).observe(stage);

  renderer.setAnimationLoop((timestamp) => {
    const playing = !reducedMotion.matches;
    const seconds = priorFrame === undefined ? 0 : Math.min((timestamp - priorFrame) / 1000, 0.05);
    priorFrame = timestamp;
    if (playing) {
      time.value += seconds;
      updateSpecimens(time.value);
    }
    const moved = controls.update();
    if (leftOverview && controls.getDistance() >= overviewThreshold) restoreOverview();
    const reacted = navigation.update(time.value, seconds, playing);
    const hermitCrabReacted = quizEntrance.update(seconds, playing);
    if (playing || moved || reacted || hermitCrabReacted || needsRender) {
      render();
      needsRender = false;
    }
  });
}

function addLighting(scene) {
  scene.add(new THREE.HemisphereLight(0xc9edf4, 0x576860, 1.55));

  const daylight = new THREE.DirectionalLight(0xe9f6d7, 2.45);
  daylight.position.set(-8, 13, 3.8);
  daylight.target.position.set(0, 0, -6);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(1536, 1536);
  Object.assign(daylight.shadow.camera, {
    left: -15,
    right: 15,
    top: 14,
    bottom: -14,
    near: 0.5,
    far: 49,
  });
  daylight.shadow.bias = -0.0004;
  daylight.shadow.normalBias = 0.028;
  scene.add(daylight, daylight.target);

  const fill = new THREE.DirectionalLight(0x78bacd, 0.62);
  fill.position.set(7, 6, -8);
  scene.add(fill);
}

try {
  startOcean();
} catch (error) {
  console.error("Could not start the ocean view", error);
  delete stage.dataset.ready;
  canvas.hidden = true;
  status.textContent = "The ocean view needs a browser with WebGL enabled.";
}
