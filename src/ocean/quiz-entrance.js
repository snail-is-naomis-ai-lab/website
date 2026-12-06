import * as THREE from "three";
import { hermitReactionDuration, makeHermitCrab } from "../specimens/hermit-crab.js";
import { lerp, smoothstep } from "../specimens/specimen-geometry.js";
import { makeContactShadow } from "../specimens/specimen-motion.js";

export function addQuizEntrance(scene, canvas, link, perches) {
  const { model, pose } = makeHermitCrab();
  scene.add(model);

  pose(0, 0, hermitReactionDuration, true);
  const box = new THREE.Box3().setFromObject(model).expandByScalar(0.10);
  const contact = makeContactShadow(0.95, () => 0);
  contact.follow(0, -0.13, 0);
  model.add(contact.shadow);
  const corners = [];
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    }
  }
  const point = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const slope = new THREE.Vector3();
  const heading = new THREE.Quaternion();
  const hit = { left: 0, top: 0, right: 0, bottom: 0 };
  const cursor = new THREE.Vector2();
  let cursorOverCanvas = false;
  let press = null;
  let walkTime = 0;
  let reactionTime = 0;
  let perch = perches.foreground;

  function contains(x, y) {
    return !link.hidden && x >= hit.left && x <= hit.right && y >= hit.top && y <= hit.bottom;
  }

  function trackPointer(event) {
    cursorOverCanvas = event.pointerType !== "touch" && event.buttons === 0;
    cursor.set(event.offsetX, event.offsetY);
    if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) {
      press = null;
    }
  }

  canvas.addEventListener("pointerenter", trackPointer);
  canvas.addEventListener("pointermove", trackPointer);
  canvas.addEventListener("pointerleave", () => { cursorOverCanvas = false; });
  canvas.addEventListener("pointerdown", (event) => {
    cursorOverCanvas = false;
    press = event.isPrimary && event.button === 0 && contains(event.offsetX, event.offsetY)
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (press?.id !== event.pointerId) return;
    const tapped = Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 8
      && contains(event.offsetX, event.offsetY);
    press = null;
    if (tapped) link.click();
  });
  function cancelPress(event) {
    if (press?.id === event.pointerId) press = null;
  }
  canvas.addEventListener("pointercancel", cancelPress);
  canvas.addEventListener("lostpointercapture", cancelPress);

  function resize(aspect) {
    perch = aspect >= 0.72 ? perches.foreground : perches.reef;
  }

  function followRock(crossing, yaw) {
    const x = perch.x + lerp(-perch.halfSpan, perch.halfSpan, crossing);
    const z = perch.z + 0.09 * Math.sin(Math.PI * crossing);
    if (model.position.x === x && model.position.z === z) return;
    const { height } = perch;
    const sample = 0.19;
    slope.set(height(x - sample, z) - height(x + sample, z), 2 * sample,
      height(x, z - sample) - height(x, z + sample)).normalize();
    model.position.set(x, height(x, z) + 0.015, z);
    heading.setFromAxisAngle(up, yaw);
    model.quaternion.setFromUnitVectors(up, slope).multiply(heading);
  }

  function update(delta, motion) {
    const hovered = cursorOverCanvas && contains(cursor.x, cursor.y);
    const engaged = hovered || press !== null || link === document.activeElement;
    canvas.classList.toggle("over-hermit-crab", hovered);

    if (motion && !engaged) walkTime += delta;
    const lap = walkTime % 11;
    const outward = smoothstep(lap, 1.35, 4.30);
    const returning = smoothstep(lap, 6.60, 9.75);
    const crossing = outward - returning;
    const outwardSteps = Math.sin(Math.PI * outward);
    const returnSteps = Math.sin(Math.PI * returning);
    followRock(crossing, 0.43 + 0.25 * (outwardSteps - returnSteps));

    const next = motion
      ? THREE.MathUtils.clamp(reactionTime + (engaged ? delta : -delta * 2.6), 0, hermitReactionDuration)
      : (engaged ? hermitReactionDuration : 0);
    const changed = next !== reactionTime;
    reactionTime = next;
    pose(walkTime, outwardSteps + returnSteps, reactionTime, engaged);
    return changed;
  }

  function project(camera, width, height) {
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    for (const corner of corners) {
      point.copy(corner).applyMatrix4(model.matrixWorld).project(camera);
      const x = (1 + point.x) * width / 2;
      const y = (1 - point.y) * height / 2;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }

    const depth = point.copy(model.position).project(camera).z;
    link.hidden = depth < -1 || depth > 1 || right < 0 || left > width || bottom < 0 || top > height;
    if (link.hidden) return;

    const x = Math.round((left + right) / 2);
    const y = Math.round((top + bottom) / 2);
    const targetWidth = Math.max(44, Math.ceil(right - left));
    const targetHeight = Math.max(44, Math.ceil(bottom - top));
    hit.left = x - targetWidth / 2;
    hit.right = x + targetWidth / 2;
    hit.top = y - targetHeight / 2;
    hit.bottom = y + targetHeight / 2;
    link.style.width = `${targetWidth}px`;
    link.style.height = `${targetHeight}px`;
    link.style.transform = `translate(${hit.left}px, ${hit.top}px)`;
  }

  return { resize, update, project };
}
