// Start only after the shared desktop entry point has built the menu.
document.documentElement.classList.add('diorama');

// Keep the renderer notice visible through the desktop license panel too.
const game = document.getElementById('game-license');
const engine = document.getElementById('three-license');
if (game && engine) game.textContent += '\n\nThree.js\n' + engine.textContent;
