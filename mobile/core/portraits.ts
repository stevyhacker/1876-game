import male from '../../src/art/warrior.svg?raw';
import female from '../../v6/src/planinka.svg?raw';

const elder = male.replace(
  '</svg>',
  `<path d="M292 307L311 321L348 323L392 285L407 235L432 240L427 323L390 387L334 424L336 399L303 413L307 378L291 359Z" fill="#9a9885" stroke="#14242b" stroke-width="10"/>
<path d="M295 309L328 334L373 318L407 277L378 349L347 378L359 349L322 382L320 350L313 371Z" fill="#ffdfaa"/>
<path d="M435 208L456 261L485 281L458 245L494 264L450 214L473 224Z" fill="#e4ba84"/>
<path d="M287 284Q328 263 355 290L397 298L346 308L310 289L267 306Z" fill="#f8dfac" stroke="#15242b" stroke-width="5"/>
<path d="M290 127Q361 109 546 160" stroke="#dcac60" stroke-width="8" fill="none"/></svg>`,
);
const falconer = female
  .replaceAll('#b12519', '#215776')
  .replaceAll('#651e21', '#122e44')
  .replaceAll('#e2471b', '#377779')
  .replace(
    '</svg>',
    `<path d="M138 41L154 21L193 17L226 51L216 67L181 38L164 37L130 51Z" fill="#ffbe52" stroke="#2e252a" stroke-width="3"/>
 <path d="M190 43Q233 -20 249 -12L227 29L212 34L227 35L204 53Z" fill="#ffdfae" stroke="#17272b" stroke-width="4"/>
 <path d="M179 44l12 -10 10 10 -10 17Z" fill="#a8281a" stroke="#ffd580" stroke-width="4"/></svg>`,
  );
export const avatars = [male, female, elder, falconer].map((s, i) => {
  const box = i % 2 ? '50 -10 222 222' : '55 -35 575 575';
  return (
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(s.replace(/viewBox="[^"]+"/, 'viewBox="' + box + '"'))
  );
});
export const cameo = (i: number, trim: string) =>
  '<span class="hero-face face-' +
  i +
  '" style="--trim:' +
  trim +
  '"><img alt="" src="' +
  avatars[i] +
  '"></span>';
