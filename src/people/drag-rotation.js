export function enableDragRotation(view, turn) {
  let pointer = null;
  let lastX = 0;

  view.addEventListener("pointerdown", (event) => {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    lastX = event.clientX;
    view.setPointerCapture(pointer);
  });
  view.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointer) return;
    turn((event.clientX - lastX) * 0.017);
    lastX = event.clientX;
  });
  view.addEventListener("lostpointercapture", () => { pointer = null; });
  view.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    turn(event.key === "ArrowLeft" ? -0.17 : 0.17);
  });
  view.tabIndex = 0;
}
