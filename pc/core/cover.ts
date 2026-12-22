// The landscape and the animated foreground are separate canvases. A display
// reset empties both backing stores but only the foreground is painted every
// frame. Restore both layers, even if a menu is paused or motion is reduced.
export function keepCover<T extends { resize: (w: number, h: number) => void }>(
  container: HTMLElement,
  scene: T,
) {
  let frame = 0;
  const redraw = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      scene.resize(innerWidth, innerHeight);
    });
  };
  for (const layer of container.querySelectorAll('canvas.panorama, canvas.wind')) {
    layer.addEventListener('contextrestored', redraw);
  }
  return scene;
}
