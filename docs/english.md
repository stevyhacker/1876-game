# Montenegro, 1876

[Play all six games](https://play.bogosavljevic.me/) · [From 2D to 3D trailer (20s)](trailer/) · [Crnogorski](../README.md) · [MIT license](../LICENSE)

Six free games explore Montenegro in 1876. Play any of the 21 editions in a browser, including five standalone demos. The games were made with OpenAI Codex. Code draws the scenery. Galop 3D also uses [Grab3D’s CC0 horse model](../galop3d/assets/horse.txt). Each game has a different [instrumental score](../assets/music/) generated with Google Lyria 4, inspired by Montenegrin music of the period. The six pieces range from a bowed call inspired by the gusle to a pastoral flute melody. The [sound effects](../assets/foley/) mix short clips from Google Lyria 4 with custom sound synthesis.

## Expanded editions

| Game | 3D | PC 2D | Touch | Standalone stories |
| --- | --- | --- | --- | --- |
| Odbrana | [Play](https://play.bogosavljevic.me/odbrana-3d) | [Play](https://play.bogosavljevic.me/odbrana-pc) | [Play](https://play.bogosavljevic.me/odbrana-mobile) | Three Watches · [2D](https://play.bogosavljevic.me/odbrana-pc-demo) / [3D](https://play.bogosavljevic.me/odbrana-3d-demo) |
| Posljednji junak | [Play](https://play.bogosavljevic.me/posljednji-junak-3d) | [Play](https://play.bogosavljevic.me/posljednji-junak-pc) | [Play](https://play.bogosavljevic.me/posljednji-junak-mobile) | The Courier · [2D](https://play.bogosavljevic.me/posljednji-junak-pc-demo) / [3D](https://play.bogosavljevic.me/posljednji-junak-3d-demo) |
| Katun | [Play](https://katun.bogosavljevic.me/) | [Play](https://play.bogosavljevic.me/katun-pc) | [Play](https://play.bogosavljevic.me/katun-mobile) | First Summer · [2D](https://play.bogosavljevic.me/katun-pc-demo) |
| Galop | [Play](https://play.bogosavljevic.me/galop-3d) | [Play](https://play.bogosavljevic.me/galop) | [Play 3D](https://play.bogosavljevic.me/galop-3d) | Montenegro Cup |

The expanded editions support English and Montenegrin. The original Galop 2D is in Montenegrin. In [Galop 3D](../galop3d/), steer with A and D, sprint with Shift and jump with Space. [Odbrana](../pc/README.md#odbrana) has 48 maps and an editor. [Posljednji junak 3D](../diorama/) has 24 missions, local co-op and timed combat. Move with **WASD**, strike with **J**, parry with **K** and use your weapon with **L**. In [Katun 3D](../katun3d/), follow the bells, fish from the bridge and cook supper. Press **V** to switch between walking and managing the farm. The [mobile projects](../mobile/) include the iOS and Android hosts.

[Download all 21 editions for your browser](https://github.com/stevyhacker/1876-game/releases/latest/download/1876-browser-games.zip). Extract the ZIP and open `index.html`. For [Windows and Linux x64](https://github.com/stevyhacker/1876-game/releases/latest), choose the matching unsigned archive and extract the whole folder. Find Katun 3D and Galop 3D in v1.3.0 and [the earlier desktop games and demos in v1.2.0](https://github.com/stevyhacker/1876-game/releases/tag/v1.2.0). Each edition has a separate local save. For 3D, use hardware acceleration and WebGL 2.

## Original games

The six originals are in Montenegrin. Press **Igraj** to play, **Nastavi** to continue or **Kako igrati** for the controls. You can use a phone in either orientation, a mouse or a keyboard.

| Game | First steps |
| --- | --- |
| [Vučji do](https://play.bogosavljevic.me/vucji-do) | Vuk runs automatically. Press Space to jump, J to attack and Shift to dodge. Follow the highlighted cues. |
| [Odbrana](https://play.bogosavljevic.me/odbrana) | Tap a **+** to build. Choose **Kreni** to start the first wave. Move Vuk to a stretch of road that needs help. |
| [Galop](https://play.bogosavljevic.me/galop) | Steer with the arrows, hold **Galop** or Shift to sprint, and tap **Skok** or press Space to jump. Finish in the top three to unlock the next race. |
| [Vojvoda](https://play.bogosavljevic.me/vojvoda) | Tap a red arrow to send your first squad. Pick a card and tap a road, or drag a card onto it. Move Vuk between the two roads. A green **+** reinforces a full road. |
| [Posljednji junak](https://play.bogosavljevic.me/posljednji-junak) | Find three letters in Grahovo and deliver them to the tower. Tap the objective to choose a destination, or move with the stick. **Pohod** opens the chapter map. **Izazovi** keeps a separate save for the survival challenges. |
| [Katun](https://play.bogosavljevic.me/katun) | Tap the pasture marked with a sheep, harvest hay and build a **Sjenik**. Tap **Izdig** when ready to head to the summer settlement. |

Progress stays in your browser. The original standalone links still work. To keep an existing save, use the same address and browser where you started.

## Build and play offline

For the complete library, use Node.js 24 or later, npm and the `zip` command.

```sh
npm ci
npm --prefix pc ci --ignore-scripts
npm --prefix diorama ci --ignore-scripts
npm --prefix katun3d ci --ignore-scripts
npm run play:check-all
npm run play:complete
```

Open `play/offline/dist/complete/index.html`. The matching ZIP is in the same directory. The [PC guide](../pc/) covers desktop packaging and the [3D guide](../diorama/) covers the additional renderers.

### Originals only

Use Node.js 22.18 or newer with npm. From the repository root, run

```sh
npm ci
npm run play:verify
```

This checks TypeScript, runs the simulation tests and builds all six games. Open any of the following files directly in a browser.

- `play/dist/vucji-do.html`
- `play/dist/odbrana.html`
- `play/dist/galop.html`
- `play/dist/vojvoda.html`
- `play/dist/posljednji-junak.html`
- `play/dist/katun.html`

For a portable collection, run `npm run play:offline` with the `zip` command installed. Open `play/offline/dist/index.html` or copy `play/offline/dist/1876-igre.zip` to another device, extract it and open `index.html`. Use the browser’s Back button to pick a different game.

The music is embedded in each game and resumes where you paused. In the pause menu, turn off **Muzika** to play with effects alone. The speaker button mutes all audio. The browser saves the music preference under `1876-melody` when storage is available.

Each HTML file contains its own scripts, art, fonts, sound and licenses. The PNGs are for link previews. The games work offline, and the external historical references need a connection.

To play on a phone connected to the same private Wi-Fi network, run `npm run play:phone` and scan the QR code. Press Ctrl+C to stop sharing.

For live editing, run `npm run dev` and open the displayed address with the path `/`, `/v2/`, `/v3/`, `/v4/`, `/v5/` or `/v6/`.

## Where to look in the code

- The [landscape renderer](../src/art/land.ts) draws the ridges, stone houses and forests with Canvas 2D. The [portrait](../src/art/warrior.svg) and [horse](../v3/src/dorat.svg) use SVG paths.
- The [runner simulation](../src/game/simulation.ts) and [pose calculation](../src/game/pose.ts) separate motion from rendering.
- [Odbrana](../v2/src/battle.ts) manages waves, upgrades and unit movement. The [map](../v2/src/terrain.ts) is drawn from code.
- [Galop](../v3/src/race.ts) models pace, stamina and jumps. The [horse animation](../v3/src/rider.ts) and [hoofbeats](../v3/src/sound.ts) follow the same stride.
- [Vojvoda](../v4/src/war.ts) runs two simultaneous fronts with marching formations, bridge control, escorts and a mobile commander. [Posljednji junak](../v5/src/mission.ts) uses six authored maps with finite encounters, optional seals, a moving camera and obstacle-aware travel. [Katun](../v6/src/year.ts) models a flock, construction, trade and seasonal moves between two settlements. Read the [background on Katun](../v6/README.md#istorijski-okvir) for its historical sources.
- The [historical notes](istorija.md) link to sources. The 1876 campaign and Battle of Vučji do provide the setting. Vuk, the races and the game scenarios are fictional.

## Reuse

The [MIT license](../LICENSE) covers the game code, original artwork and music. Vollkorn and Source Sans 3 retain their SIL Open Font License 1.1 notices. The [build](../scripts/notices.mjs) embeds those notices with the game license in each standalone file.

See the [publishing notes](../play/README.md) for the website and the separate game builds.
