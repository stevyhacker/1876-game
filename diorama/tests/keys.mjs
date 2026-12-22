// Only read cues the player can see. No access to engine state or injected game APIs.
export function keyboard(page) {
  let next = 0;
  return async function play() {
    const info = await page.evaluate(() => {
      if (!document.querySelector('#j-curtain[hidden]') || document.querySelector('dialog[open]')) return;
      const has = (s) => !!document.querySelector(s);
      return {
        warning: has('[data-move=guard].danger'),
        chain: has('[data-move=cut].sweet'),
        swing: has('[data-move=cut].ready'),
        special: has('[data-move=unleash].ready'),
        rally: has('[data-action-key="1"].ready'),
        stamina: +document.querySelector('.j-stamina').getAttribute('aria-valuenow'),
        timer: document.querySelector('#j-time span').innerText,
      };
    });
    if (!info) return;
    const { warning, chain, special, rally, swing, stamina } = info;
    const now = Date.now();
    let key = '';
    if (warning) key = 'k';
    else if (swing && chain) key = 'j';
    else if (now < next) return;
    else if (rally && stamina < 70) key = 'e';
    else if (special && stamina > 39) key = 'l';
    else if (swing && stamina > 19) key = 'j';
    if (key) {
      await page.keyboard.press(key);
      next = now + (key === 'j' ? 472 : key === 'k' ? 283 : 495);
    }
  };
}
