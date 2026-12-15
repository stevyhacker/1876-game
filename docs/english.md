# Montenegro, 1876

[Play all three games](https://stevan.bogosavljevic.me/games/) · [Crnogorski](../README.md) · [MIT license](../LICENSE)

Vuk carries a message through the mountains, defends four passes and races on horseback. I made these three browser games with OpenAI Codex. They share a setting, an illustrated style and a soundtrack. Each plays differently.

The games are in Montenegrin. Press **Igraj** to play, **Nastavi** to continue or **Kako igrati** for the controls. You can use a phone in either orientation, a mouse or a keyboard.

| Game | First steps |
| --- | --- |
| [Vučji do](https://play.bogosavljevic.me/vucji-do) | Vuk runs automatically. Press Space to jump, J to attack and Shift to dodge. Follow the highlighted cues. |
| [Odbrana](https://play.bogosavljevic.me/odbrana) | Tap a **+** to build. Choose **Kreni** to start the first wave. Move Vuk to a stretch of road that needs help. |
| [Galop](https://play.bogosavljevic.me/galop) | Steer with the arrows, hold **Galop** or Shift to sprint, and tap **Skok** or press Space to jump. Finish in the top three to unlock the next race. |

Progress stays in your browser. The original standalone links still work. To keep an existing save, use the same address and browser where you started.

## Build and play offline

Use Node.js 22.18 or newer with npm. From the repository root, run

```sh
npm ci
npm run play:verify
```

This checks TypeScript, runs the simulation tests and builds all three games. Open any of the following files directly in a browser.

- `play/dist/vucji-do.html`
- `play/dist/odbrana.html`
- `play/dist/galop.html`

Each HTML file contains its own scripts, art, fonts, sound and licenses. The PNGs are for link previews. The games work offline, and the external historical references need a connection.

For live editing, run `npm run dev` and open the displayed address with the path `/`, `/v2/` or `/v3/`.

## Where to look in the code

- The [landscape renderer](../src/art/land.ts) draws the ridges, stone houses and forests with Canvas 2D. The [portrait](../src/art/warrior.svg) and [horse](../v3/src/dorat.svg) use SVG paths.
- The [runner simulation](../src/game/simulation.ts) and [pose calculation](../src/game/pose.ts) separate motion from rendering.
- [Odbrana](../v2/src/battle.ts) manages waves, upgrades and unit movement. The [map](../v2/src/terrain.ts) is drawn from code.
- [Galop](../v3/src/race.ts) models pace, stamina and jumps. The [horse animation](../v3/src/rider.ts) and [hoofbeats](../v3/src/sound.ts) follow the same stride.
- The [historical notes](istorija.md) link to sources. The 1876 campaign and Battle of Vučji do provide the setting. Vuk, the races and the game scenarios are fictional.

## Reuse

The [MIT license](../LICENSE) covers the game code, original artwork and music. Vollkorn and Source Sans 3 retain their SIL Open Font License 1.1 notices. The [build](../scripts/notices.mjs) embeds those notices with the game license in each standalone file.

See the [publishing notes](../play/README.md) for the website and the separate game builds.
