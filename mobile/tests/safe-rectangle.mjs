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

// Run inside the WebView. Invisible buttons can still accept taps after a
// graphics reset, so check the ground and the sprite at each actual target.
export function battlefieldVisible() {
  const backdrop = document.querySelector('#arena .terrain');
  const units = document.querySelector('#arena .action');
  const sites = document.querySelectorAll('#arena .buildpad');
  if (!backdrop || !units || !units.clientWidth || !sites.length) return false;
  const ground = backdrop.getContext('2d');
  const live = units.getContext('2d');
  const rect = units.getBoundingClientRect();
  const scale = units.width / rect.width;
  if (Math.abs(live.getTransform().a - scale) > 0.01) return false;
  if (!ground.getImageData(backdrop.width / 2, backdrop.height / 2, 1, 1).data[3]) return false;
  return [...sites].every((button) => {
    const p = button.getBoundingClientRect();
    const x = (p.x + p.width / 2 - rect.x) * scale;
    const y = ((p.y + p.height * 0.56 - rect.y) * units.height) / rect.height;
    return live.getImageData(x, y, 1, 1).data[3] > 180;
  });
}
