import { button, icon, key, t, tip, modal } from '../../pc/core/desk.ts';
import { touchMode } from './touch.ts';

const walk =
  '<circle cx="14" cy="4" r="2"/><path d="M4 13 7 8l5-1 4 4 5 1M12 7 10 14l5 3 1 6M10 14l-2 5-5 3"/>';
const farm = '<path d="m2 10 10-8 10 8M5 9v12h14V9M10 21v-8h4v8M4 17H1M23 17h-3"/>';
const plane = '<path d="m12 3 8 18-8-4-8 4z" fill="currentColor"/>';
const svg = (body: string) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.83" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
export const walkLabel = (on: boolean) =>
  on ? svg(farm) + t('Imanje', touchMode() ? 'Farm' : 'Farm view') : svg(walk) + t('Šetnja', 'Walk');
export const tray = () => `
<div class="k-plane"><div class="k-gl"></div><div class="k-fields"></div><div class="k-bursts"></div></div>
<div class="k-zoom">
 <button type="button" class="p-btn small k-switch" ${tip(t('Promijeni pogled', 'Change view') + ' · V')}>${walkLabel(false)}</button>
 ${button('out', '−', 'small', t('Udalji', 'Zoom out') + ' · −') + button('fit', '100%', 'small', t('Cijelo imanje', 'Entire farm') + ' · 0') + button('in', '+', 'small', t('Približi', 'Zoom in') + ' · +') + button('hide', icon('fullscreen'), 'small', t('Sakrij trake', 'Hide interface') + ' · H')}
 <button type="button" class="p-btn small k-help3" aria-label="${t('Komande', 'Controls')}" ${tip(t('Komande', '3D controls'))}>?</button>
</div>
<div class="k-tour"><span></span><button type="button" aria-label="${t('Zatvori', 'Dismiss')}">${icon('close')}</button></div>
<button class="k-bells" type="button" hidden>${svg(plane)}<span><strong></strong><small></small></span></button>
<button class="k-onward" type="button" hidden>${icon('book')}<span></span>${icon('next')}</button>
<div class="k-cue" hidden></div>
<div class="k-actions"><button class="p-btn k-near" hidden></button><button class="p-btn k-leap">${t('Skoči', 'Jump')}</button></div>
<div class="k-stick"><i></i></div>
<button class="k-return" data-pc="hide" aria-label="${t('Prikaži trake', 'Show interface')}">${icon('fullscreen')}</button>
<button class="k-fold" type="button">${icon('book')}<span>${t('Ciljevi', 'Goals')}</span></button>`;
export const mobaHelp = () =>
  `<p>${t(
    'Jednom u svako godišnje doba izaberi posao na kartici Moba u meniju Imanje ili priđi mjestu označenom srcem u šetnji. Zajednički rad donosi više zaliha i jača bliskost.',
    'Once a season, choose a job under Family work in Estate or use the heart action on a walk. Working together earns extra supplies and strengthens your bond.',
  )}</p>`;
const supperHelp = () =>
  `<p>${t(
    'U proljeće priđi ukućanima za savjet. Na mostu zabaci udicu i povuci kad plovak potone. Vrati jagnjad, pa kod kuće tri puta promiješaj čorbu za dva hljeba.',
    'In spring, talk to your family for clues. Cast from the bridge and reel in when the float dips. Bring the lambs back, then stir the soup three times by the house for two loaves.',
  )}</p>`;
export function touchHelp() {
  return `<section class="k-help3d">
    <h3>${walkLabel(false)}</h3>
    <p>${t('Dodirni tlo ili pomjeri palicu lijevim palcem. Za trčanje povuci palicu do zlatnog oboda. Desnim palcem okreni pogled ili dodirni Skoči.', 'Tap the ground or move the stick with your left thumb. Push to the gold rim to run. Use your right thumb to look around or tap Jump.')}</p>
    <p>${t('Dodirni strelicu da pratiš zvona. Ponovo je dodirni da staneš. Vrati tri jagnjeta stadu za tri snopa sijena i dvije vune. Priđi zgradi ili šumi za radnju iznad dugmeta Skoči.', 'Tap the compass to follow the bells. Tap again to stop. Bring three lambs back for three bundles of hay and two fleeces. Walk up to a building or forest to use the action above Jump.')}</p>
    ${supperHelp()}
    <h3>${walkLabel(true)}</h3>
    ${mobaHelp()}
    <p>${t('Dodirni šumu, krš ili livadu za drvo, kamen ili sijeno. Dodirni pašnjak da pozoveš stado. Povuci jednim prstom da okreneš pogled, sa dva da pomjeriš mapu. Raširi prste da približiš pogled. Dodirni procenat da vidiš cijelo imanje.', 'Tap a forest, rocks or meadow for wood, stone or hay. Tap a pasture to call the flock. Drag with one finger to orbit or two to pan. Pinch to zoom. Tap the percentage to fit the whole farm.')}</p>
    <p>${t('U meniju Gradnja izaberi objekat. Dodirni tlo ili povuci da izabereš mjesto. Kad je krug zelen, dodirni Postavi. Za predloženo mjesto dodirni Smjesti. Za selidbu dodirni zgradu, pa Premjesti.', 'Choose a building in Build. Tap or drag to preview a site. Tap Place when the ring is green, or use Auto place for the suggested spot. To relocate, tap the building and choose Move.')}</p>
    <p>${t('U meniju Imanje pogledaj ciljeve. Dugme Više otvara porodicu, zanate i druge poslove. Dodirni brzinu za 1×, 2× ili 4×, a pauzu da zaustaviš vrijeme.', 'See goals in Estate. Open More for family, crafting and other tasks. Tap the speed to cycle through 1×, 2× and 4×. Tap pause to freeze time.')}</p>
   </section>`;
}
export function help() {
  if (touchMode()) return modal(t('Kroz katun', 'Explore in 3D'), touchHelp());
  modal(
    t('Kroz katun', 'Explore in 3D'),
    `<section class="k-help3d">
  <h3>${walkLabel(true)}</h3>
  ${mobaHelp()}
  <p>${t('Pritisni na šumu, krš ili livadu da sakupiš građu i sijeno. Pašnjak zove stado. Odaberi cilj da vidiš naredni korak.', 'Pick forests, rocks or meadows to collect supplies. Choose a pasture to call the flock. Select a goal to see what to do next.')}</p>
  <p>${t('Povuci da okreneš pogled. Pomjeraj se sa dva prsta, desnim klikom i povlačenjem ili', 'Drag to orbit. Pan with two fingers, right-drag or')} ${key('WASD')}. ${t('Približi pogled točkićem ili sa dva prsta.', 'Zoom with the wheel or pinch.')} ${key('0')} ${t('vraća cijelo imanje.', 'fits the farm.')}</p>
  <p>${t('Izaberi Gradnja i postavi objekat na zelenu čistinu. Za prvu slobodnu lokaciju pritisni', 'Choose Build, then place the building on a green clearing. For the nearest free spot, press')} ${key('Enter')}.</p>
  <h3>${walkLabel(false)} ${key('V')}</h3>
  <p>${t('Pritisni tlo za šetnju ili koristi kružnu palicu ili', 'Tap the ground to walk, use the thumbstick or')} ${key('WASD')}. ${key('Shift')} ${t('trčanje', 'run')} · ${key('R')} ${t('radnja', 'interact')} · ${key('J')} ${t('skok', 'jump')} · ${key('Q')} ${key('E')} ${t('okret', 'turn')}.</p>
  <p>${t('Prati zvona, pronađi tri jagnjeta i dovedi ih do stada. Klikni na kompas ili pritisni G za praćenje. Nagrada je tri snopa sijena i dvije vune.', 'Find the three missing lambs and lead them back to the flock. Click the compass or press G to follow the trail. You’ll earn three bundles of hay and two fleeces.')}</p>
  ${supperHelp()}
  <p>${key('H')} ${t('sakrij trake', 'hide interface')} · ${key('Space')} ${t('zaustavi vrijeme', 'pause time')} · ${key('Esc')} ${t('meni', 'menu')}</p>
 </section>`,
  );
}
