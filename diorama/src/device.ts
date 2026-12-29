import type {} from '../../mobile/core/platform.ts';
import { stats } from '../../pc/junak/insights.ts';
// Keep the graphics probe and renderer on the same canvas. For a desktop
// window, let Chromium present the first frame and select the compositor
// before opening a WebGL context. On display changes that can mean falling
// back to readback while keeping the actual 3D drawing on the GPU.
export const surface = document.createElement('canvas');
export let supported = false;
export function softwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  return /swiftshader|llvmpipe|software rasterizer|softpipe/i.test(name);
}

export async function launch(start: () => void) {
  const app = document.querySelector('#app')!;
  const cnr = window.game1876?.mirror?.['1876.language'] === '"cnr"';
  const t = (a: string, b: string) => (cnr ? a : b);
  document.documentElement.lang = cnr ? 'cnr-Latn' : 'en';
  if (window.highlands) {
    app.innerHTML =
      '<section class="d-gpu"><small>' + t('Crna Gora', 'Montenegro') + ' ✦ 1876</small></section>';
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }
  const gl = surface.getContext('webgl2', {
    preserveDrawingBuffer: true,
    alpha: false,
    powerPreference: 'high-performance',
  });

  const boot = (three: boolean) => {
    supported = three;
    document.documentElement.classList.add(three ? 'accelerated' : 'compatible');
    start();
  };
  if (gl && !softwareWebGL(gl)) return boot(true);

  // With software rasterization even the title screen can take seconds per
  // frame. Let the player choose before constructing terrain or shadow maps.
  const key = '1876.classic.' + __GAME__ + (__DEMO__ ? '.trial' : '');
  let mode: string | null = null;
  try {
    mode = sessionStorage.getItem(key);
  } catch {
    // Browsers can disable storage for local files.
  }
  if (mode === 'yes') return boot(false);
  if (gl && mode === '3d') return boot(true);
  stats?.mark('view_choice', { webgl: !!gl });
  const heading = gl
    ? t('Izaberi prikaz', 'Choose a view')
    : t('WebGL 2 nije dostupan', 'WebGL 2 is unavailable');
  const note = gl
    ? t(
        'Bez hardverskog ubrzanja 3D prikaz može biti veoma spor. Za bržu igru izaberi 2D. Oba prikaza koriste iste komande i sačuvane pozicije.',
        'Hardware acceleration is off. Choose 2D for smoother play. Both views use the same controls and saved games.',
      )
    : t(
        'Za 3D prikaz uključi hardversko ubrzanje i ponovo pokreni igru. Možeš igrati i u 2D prikazu sa istim napretkom.',
        'Enable hardware acceleration and restart the game for 3D. You can also play in 2D with the same progress.',
      );
  app.innerHTML = `<section class="d-gpu"><div>
    <small>${t('Crna Gora', 'Montenegro')} ✦ 1876</small>
    <h1>${heading}</h1>
    <p>${note}</p>
    <button id="classic">${t('Igraj u 2D', 'Play in 2D')}</button>
    <button id="${gl ? 'enable-3d' : 'retry'}">${gl ? t('Igraj u 3D', 'Play in 3D') : t('Pokušaj opet', 'Try again')}</button>
  </div></section>`;
  const select = (three: boolean) => {
    try {
      sessionStorage.setItem(key, three ? '3d' : 'yes');
    } catch {
      // This choice can still be used until the tab reloads.
    }
    boot(three);
  };
  const play = app.querySelector<HTMLButtonElement>('#classic')!;
  play.onclick = () => select(false);
  if (gl) app.querySelector<HTMLButtonElement>('#enable-3d')!.onclick = () => select(true);
  else app.querySelector<HTMLButtonElement>('#retry')!.onclick = () => location.reload();
  play.focus();
}
