import * as THREE from "three";
import { inkDuration, makeInkCloud } from "./ink.js";
import { makeAboutSnail, makeBlogMarker, makePeopleBowl } from "./navigation-models.js";
import { makeOyster } from "./oyster.js";

export function addModelLighting(scene) {
  scene.add(new THREE.HemisphereLight(0xd9f4e5, 0x637c60, 2.1));
  const light = new THREE.DirectionalLight(0xffebcf, 2.7);
  light.position.set(-2, 4, 7);
  scene.add(light);
}

function makeMarkers(viewHeight) {
  const { model: squid, inkOrigin } = makeBlogMarker();
  const ink = makeInkCloud(viewHeight, inkOrigin);
  squid.add(ink.plume);
  return {
    about: makeAboutSnail(),
    blog: { model: squid, ink },
    people: makePeopleBowl(),
    publications: makeOyster(),
  };
}

export function createNavigation() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
  camera.position.z = 430;
  addModelLighting(scene);

  const viewHeight = { value: 1 };
  const markers = makeMarkers(viewHeight);
  const items = [...document.querySelectorAll(".destination")].map((link) => {
    const pivot = new THREE.Group();
    const marker = markers[link.dataset.object];
    pivot.add(marker.model);
    scene.add(pivot);
    const item = {
      art: link.querySelector(".destination-art"),
      pivot,
      ...marker,
      turntable: marker.turntable ?? pivot,
      hovered: false,
      focused: false,
      active: false,
      amount: 0,
      inkAge: inkDuration,
      y: 0,
      size: 1,
    };
    if (marker.react || marker.ink) {
      link.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") item.hovered = true;
      });
      link.addEventListener("pointerleave", () => { item.hovered = false; });
      link.addEventListener("focus", () => { item.focused = true; });
      link.addEventListener("blur", () => { item.focused = false; });
    }
    return item;
  });

  function resize(stage, pixelRatio) {
    viewHeight.value = stage.height * pixelRatio;
    camera.left = -stage.width / 2;
    camera.right = stage.width / 2;
    camera.top = stage.height / 2;
    camera.bottom = -stage.height / 2;
    camera.updateProjectionMatrix();
    for (const item of items) {
      const slot = item.art.getBoundingClientRect();
      const x = slot.left - stage.left + slot.width / 2 - stage.width / 2;
      item.y = stage.height / 2 - (slot.top - stage.top + slot.height / 2);
      item.size = Math.min(slot.height, slot.width + 9) * 0.54;
      item.pivot.position.set(x, item.y, 0);
      item.pivot.scale.setScalar(item.size);
    }
  }

  function update(time, delta, motion) {
    let changed = false;
    for (const [index, item] of items.entries()) {
      const { pivot, y, size } = item;
      if (motion) item.animate?.(time);
      const active = item.hovered || item.focused;
      const target = active ? 1 : 0;
      const amount = motion ? THREE.MathUtils.damp(item.amount, target, 9.5, delta) : target;
      const settled = Math.abs(amount - target) < 0.001 ? target : amount;
      if (settled !== item.amount) {
        item.amount = settled;
        item.react?.(settled);
        changed = true;
      }
      if (item.ink) {
        const start = active && !item.active ? 0 : item.inkAge;
        const age = motion ? Math.min(inkDuration, start + delta) : active ? 0.65 : inkDuration;
        if (age !== item.inkAge) {
          item.inkAge = age;
          item.ink.setAge(age);
          changed = true;
        }
      }
      item.active = active;

      const phase = time * 0.53 + index * 0.89;
      const spin = time * (0.44 + index * 0.035) + 0.37;
      const forward = Math.atan2(Math.sin(0.32 - spin), Math.cos(0.32 - spin));
      pivot.position.y = y + Math.sin(phase * 1.6) * size * 0.052 * (1 - settled);
      pivot.rotation.x = 0.12 + (1 - settled) * 0.07 * Math.cos(phase);
      item.turntable.rotation.y = spin + settled * forward;
    }
    return changed;
  }

  return { camera, scene, resize, update };
}
