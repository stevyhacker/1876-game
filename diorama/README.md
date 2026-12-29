# Crna Gora 1876 · 3D

[Odbrana 3D](https://play.bogosavljevic.me/odbrana-3d) · [Posljednji junak 3D](https://play.bogosavljevic.me/posljednji-junak-3d) · [Katun 3D](../katun3d/) · [Windows / Linux](https://github.com/stevyhacker/1876-game/releases/latest)

## Igraj

U **Odbrani** vodi junaka i brani prolaze na 48 mapa. Počni kod Starog mlina ili u Kartografu napravi svoju mapu. Izaberi mjesto i tip kule, a zatim pritisni **Space** za prvi talas. **P** zaustavlja borbu dok izdaješ naređenja. [Tri straže](https://play.bogosavljevic.me/odbrana-3d-demo) su zaseban pohod od tri bitke.

Na telefonu dodirni **+**, izaberi kulu pa dodirni **Kreni**. Prevuci **Junak**, **Pojačanje** ili **Odron** na put ili dodirni dugme pa odredište. Dodirni najavu talasa za pregled neprijatelja. Raširi dva prsta da uvećaš kartu, a za povratak na cijelu kartu dodirni procenat.

U igri **Posljednji junak** odigraj 24 zadatka u četiri knjige. Počni na Grahovu ili izaberi **Vježba · Crni kuk** i zapali tri signalne vatre. Vježba ne donosi zvjezdice za pohod. U izdanju [Glasnik](https://play.bogosavljevic.me/posljednji-junak-3d-demo) čekaju te tri posebna zadatka.

Kreći se pomoću **WASD**. Pritisni **J** za udarac. Prati zlatnu oznaku i poveži tri udarca za završni zamah. Pritisni **K** tik prije napada protivnika, pa **J** za protivudar. **L** koristi izabrano oružje, **Space** je juriš, **E** poklič, a **M** karta. Pazi na izdržljivost. U zadatku možeš dobiti najviše dva dara.

Na telefonu pomjeraj palicu lijevim palcem, a desnim dodirni **Udarac** ili **Pariraj**. Možeš i da povučeš prstom po terenu ili da dodirneš odredište. Strelica pored zadatka vodi te do cilja. Kad igrate udvoje, svako se kreće povlačenjem po svojoj polovini terena.

## Play

Open a built HTML file directly or extract a desktop archive and run the executable inside. Switch between Montenegrin and English on the title screen. **F1** opens the field guide and **Esc** pauses the game. Use a browser with hardware-accelerated WebGL 2 for 3D. When a software renderer is detected, the game asks which view to use for this session. If the device cannot create a WebGL 2 context, **Play in 2D** keeps this edition’s rules and progress.

| Edition | HTML under `diorama/dist/` | Windows x64 | Linux x64 |
| --- | --- | --- | --- |
| Defence | `odbrana/index.html` | `Odbrana3D.exe` | `Odbrana3D` |
| Three Watches | `odbrana-demo/index.html` | `Odbrana3DDemo.exe` | `Odbrana3DDemo` |
| The Last Hero | `junak/index.html` | `PosljednjiJunak3D.exe` | `PosljednjiJunak3D` |
| The Courier | `junak-demo/index.html` | `PosljednjiJunak3DDemo.exe` | `PosljednjiJunak3DDemo` |

**Defence** starts by the old mill. Pick a site and tower, then press **Space** to call a wave. **P** pauses combat for orders, **F** changes speed and **U** upgrades the selected tower. Move your hero with a right click. Use **Q**, **W** and **E** for your hero ability, recruits and a rockfall. [Maps and editor](../pc/README.md#odbrana)

On a phone, tap **+**, pick a tower and tap **Start wave**. Drag **Hero**, **Recruits** or **Rockfall** onto the road, or tap the button and then the destination. Tap the wave preview to pause and inspect the incoming troops. Pinch to zoom and tap the percentage to see the whole map again.

**The Last Hero** starts at Grahovo. Choose **Practice · Crni kuk** to learn the controls around three beacons. Attack with individual presses. Holding the key delivers one strike. Time the second and third strikes with the chain indicator to land a finisher. Parry just before impact and strike while the counter is available. A counter or finisher is required for weapon evolution. Watch your stamina and leave enough for a dash or parry. Campaign missions allow two gifts and survival runs allow five.

| Action | Player one | Player two |
| --- | --- | --- |
| Move | WASD | Arrows |
| Strike, parry, weapon | J, K, L | Comma, period, slash |
| Dash, rally | Space, E | Right Shift, Enter |

Join a second player from the campaign screen. **M** opens the map. The [original 2D PC edition](../pc/README.md#posljednji-junak) retains its automatic attacks.

On a phone, steer with the left stick and tap **Strike** or **Parry** with your right thumb. You can also drag on the field, tap a destination or use the arrow beside the mission to travel to the objective. In co-op, each player drags on their half of the field.

### Hosted Junak on Patch and play.bogosavljevic.me

**Play · Grahovo** takes a new solo player into the first mission. Press **G** or tap the arrow to approach the nearest letter. The first patrol waits for input. Strike once per swing, parry on gold and strike again to counter. Clear the circle, gather all three letters and reach the tower. The star time is a bonus goal. Choose **Campaign** for the map and local co-op. An unfinished campaign still opens with **Resume**.

`node diorama/build.mjs junak` builds both the complete portable HTML and `diorama/dist/junak-hosted/`. Use the file map from `hostedAssets()` in `hosted.mjs` for Patch and `junakWebAssets()` in `play/web-assets.mjs` for the website. These maps check the build manifest, exclude stale files and preserve relative audio URLs. Both hosted pages keep the original storage namespace. The music starts after the first playable scene and the portable edition still embeds its audio.

The hosted game reports one event per milestone per page through Patch or the existing Umami client. The `junak_` events cover the view chooser, menu, start, first action, combat, first Grahovo letter, outcome, retry and graphics failures. The five-second performance sample and 30/60-second milestones count visible gameplay frames, including time spent waiting for the first move. Pauses, menus and hidden tabs do not count. Page exits are best-effort. Compare the same build, path and layout, and separate resumed runs. A page closed before the script executes cannot send a milestone. The game sends no new events with Do Not Track or Global Privacy Control.

The browser uses storage under `pc1876.3d.` when permitted. Copying or moving a file can change the storage area in some browsers. Native packages use `Montenegro1876/<edition>/Profiles/local` in the system application data folder. The 3D games, original desktop releases, trial versions and browser previews have separate saves. These packages are unsigned and run offline without Steam.

## Build from the repository root

Use Node.js 24 or newer. The root toolchain provides esbuild, TypeScript and Playwright. The local package pins Three.js. PC packaging also needs the dependencies in `pc/`.

```sh
npm ci
npm --prefix diorama ci --ignore-scripts
npm --prefix diorama run verify
npm --prefix pc ci --ignore-scripts
node pc/scripts/package.mjs --3d
node pc/scripts/package.mjs --3d --linux
npm run pc:audit -- --3d
npm run pc:audit -- --3d --linux
```

The verifier type-checks, builds and checks the offline content policy, script digest, renderer inputs, model geometry and demo catalogs. Build just one game with `node diorama/build.mjs junak`. Native archives and SHA-256 files go to `.artifacts/diorama/releases/`. The build does not sign or upload them.

## Renderer and playtests

The original desktop simulation, campaign data, menus, music and localization drive a separate orthographic renderer. Models, articulated characters, terrain textures and shaders live in [src/world](src/world/). The art is generated from code. A cached terrain shadow pass and a dynamic character pass feed the lighting. The camera projects objectives and inverts the relief for pointer input. Maps, ledgers, captions and the HUD remain two-dimensional for readability.

[Motion](src/world/motion.ts) interpolates the final two simulation samples before each draw. Foot placement follows distance travelled. Sword cuts have a windup, contact on the gameplay hit tick and a recovery. The [trail](src/world/trails.ts) follows the moving blade in world space. Run `node --test diorama/tests/motion.test.mjs` to check these timings and the actual articulated poses.

Run browser and packaged checks on a remote runner. Browser checks use Edge on Windows or a Playwright Chromium installation on Linux. Tour pages under `proof/` use test-only fixtures to render every map at several zoom values and check projected coordinates. No fixture is bundled into the playable files.

```sh
node pc/scripts/test.mjs junak odbrana
npm --prefix diorama run test:routes
node diorama/tests/compile-tour.mjs junak
node diorama/tests/compile-tour.mjs junak-demo
node diorama/tests/tour.mjs junak
node diorama/tests/tour.mjs junak-demo
node diorama/tests/sessions.mjs junak
node diorama/tests/sessions.mjs odbrana
node diorama/tests/odbrana-touch.mjs
node diorama/tests/odbrana-touch.mjs --webkit
node diorama/tests/odbrana-touch.mjs --3d
node diorama/tests/controls.mjs
node diorama/tests/touch.mjs --3d
node diorama/tests/touch.mjs --webkit
node diorama/tests/practice.mjs
PC_DIORAMA=1 node pc/tests/hero-ui.mjs
PC_DIORAMA=1 node pc/tests/courier.mjs
PC_DIORAMA=1 node pc/tests/layout.mjs junak
PC_DIORAMA=1 node pc/tests/watches.mjs
PC_DIORAMA=1 node pc/tests/native.mjs junak junak-demo odbrana odbrana-demo
```

On a Linux runner without a GPU, the native test harness accepts `PC_SOFTWARE_GL=1` under Xvfb. This switch only affects test launches. On Windows put the selected ZIP archives and their checksums in the working directory and run `pc/tests/windows.mjs` with `PC_DIORAMA=1` and the edition keys. It verifies each digest before launching the extracted game in a temporary player profile.
