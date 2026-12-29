export * from '../../pc/katun/books.ts';
import { help as oldGuide } from '../../pc/katun/books.ts';
import { t, key } from '../../pc/core/desk.ts';
import { touchMode } from './touch.ts';
import { mobaHelp, touchHelp } from './tools.ts';

export function help() {
  if (touchMode()) return touchHelp();
  return `<h3>${t('Pogled u 3D', 'Explore in 3D')}</h3>
 <p>${t('Povuci po tlu da okreneš pogled, primakni prste ili upotrijebi točkić za zum. Pomjeri pogled sa dva prsta ili desnim klikom i povlačenjem.', 'Drag on the ground to orbit, pinch or scroll to zoom. Pan with two fingers or the right mouse button.')}</p>
 <p>${t('Izaberi Šetnja ili', 'Choose Walk or press')} ${key('V')}. ${t('Dodirni tlo ili koristi palicu za kretanje. Prati strelicu i dovedi tri jagnjeta do stada za sijeno i vunu.', 'Tap the ground or use the stick to move. Follow the compass and bring three lost lambs back to the flock for hay and wool.')}</p>
 <div class="k-bookrow"><span>${t('Hod i trčanje', 'Walk and run')}</span>${key('WASD · Shift')}</div>
 <div class="k-bookrow"><span>${t('Okret, skok i radnja', 'Look, jump and interact')}</span>${key('Q E · J · R')}</div>
 ${mobaHelp()}
 ${oldGuide()}`;
}
