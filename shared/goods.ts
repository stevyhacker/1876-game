// Hand-cut miniatures. The same outlines appear beside a price and on the map.
const shapes = {
  sheep:
    '<path fill="#e3ba7b" d="M12 25v8h4l2-8m7 0v8h4l2-11"/><path fill="#fff4cf" d="M7 20q-2-10 6-10Q16 2 23 7q9-3 10 5 8 5 2 11 0 6-9 5-7 5-12-1-10 1-7-7Z"/><path stroke="none" fill="#c59360" d="M30 12q2 12-15 12l2 2 6 3 5-3 5-1 3-10-3-1Z"/><path fill="#43403a" d="M5 17l-4-4 9 1q5-6 9 0l5-1-4 5-4 1-3 8q-9 3-10-4Z"/><path d="M8 19h2" stroke="white"/>',
  wood: '<path fill="#954322" d="M3 24l21-13 11 9-1 7-15 7Z"/><path fill="#bc662e" d="M3 17L22 5q6-1 8 6L12 26Z"/><path stroke="#ffb34f" d="M13 15l13-8M20 25l12-8"/><g fill="#ffda82"><ellipse cx="9" cy="23" rx="6" ry="8" transform="rotate(-26 9 23)"/><ellipse cx="20" cy="28" rx="5.8" ry="6.7" transform="rotate(-26 20 28)"/></g><path stroke="#b35b26" d="M8 21l2 4m9 1 2 4"/>',
  stone:
    '<path fill="#a19784" d="M2 26l9-17 12-4 12 10 3 14-21 5Z"/><path fill="#fff1c8" stroke="none" d="M4 25l8-15 10-3-7 13 3 12Z"/><path fill="#51585c" stroke="none" d="M15 20l18-5 4 13-19 4Z"/><path stroke="#938878" d="M11 28l4-9 8-13M15 20l19-5"/>',
  gold: '<path fill="#dc8721" d="M4 20a12 9 0 0 1 24 0v8a12 7 0 0 1-24 0Z"/><ellipse cx="16" cy="19" rx="12" ry="7" fill="#ffca3c"/><circle cx="25" cy="15" r="12" fill="#ffdf57"/><circle cx="25" cy="15" r="8" stroke="#cd7616" fill="#efad16"/><path fill="#fff2a9" stroke="none" d="M24 8l2 5 5 2-5 2-2 5-2-5-4-2 4-2Z"/>',
  house:
    '<path fill="#e1ab63" d="M5 18l13-12 16 9v14L21 35 5 29Z"/><path fill="#ffdf99" d="M6 15l14 3v16L6 29Z"/><path fill="#af381b" d="M2 16l9-12 17 3 10 11-17 4-10-14-8 10Z"/><path fill="#283139" d="M10 31v-9l6 2v8Zm16-8 4-2v5l-4 2Z"/>',
  tent: '<path fill="#b6371d" d="M3 31L15 8h11l11 19-13 6Z"/><path fill="#ffe4a8" d="M3 31L15 8l9 25Z"/><path fill="#17232b" d="M8 31l7-12 3 13Z"/><path stroke="#ffcc73" d="M23 14l6 13m-6-6 7-1"/>',
  wall: '<path fill="#ffe0a2" d="M4 9h7v5h5V9h8v5h5V9h7v9l-3 2v13H7V20l-3-2Z"/><path fill="#c47b47" d="M7 20h26v13H7Z"/><path d="M7 26h26M15 20v6m10-6v6m-5 0v7"/>',
  call: '<path fill="#e9a643" d="M5 29l2-7q13 0 22-16l6 7Q21 30 5 29Z"/><path fill="#ffda76" d="M24 6l5-4 9 13-5 5Z"/><path stroke="#ffe9b0" d="M9 25l12-6"/>',
  flag: '<path fill="#c63619" d="M9 6q8-4 15 0 5 3 13-1v18q-8 3-14 0-7-3-14 0Z"/><path stroke-width="3" stroke="#ffdf9f" d="M19 7v13m-8-7 17 1"/><path stroke="#ffd782" stroke-width="3" d="M7 3v33"/>',
};
export type Good = keyof typeof shapes;
export function good(k: Good) {
  return (
    '<svg class="good" aria-hidden="true" viewBox="0 0 40 40" stroke="#242027" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
    shapes[k] +
    '</svg>'
  );
}
export const supply: Good[] = ['sheep', 'wood', 'stone', 'gold'];
export const price = (cost: number[], keys = supply) =>
  cost.map((n, i) => (n ? '<span>' + good(keys[i]) + n + '</span>' : '')).join('');
