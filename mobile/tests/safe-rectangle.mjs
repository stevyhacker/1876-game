// The browser and the debug Android WebView use identical geometry checks.
export const hud = {
  odbrana: ['.defencebar', '#zlato', '.arsenal'],
  katun: ['.larder', '.season-tools', '.season strong', '.rural'],
  // The banner background deliberately extends under the camera.
  junak: ['.status', '.run-watch b', '.right-tools', '.skills'],
};

export function unsafeControls({ labels, edges: [top, right, bottom, left] }) {
  const out = [];
  for (const selector of labels) {
    const r = document.querySelector(selector).getBoundingClientRect();
    if (
      !r.width ||
      !r.height ||
      r.top < top - 1 ||
      r.left < left - 1 ||
      r.right > innerWidth - right + 1 ||
      r.bottom > innerHeight - bottom + 1
    )
      out.push([selector, r.toJSON()]);
  }
  return out;
}
