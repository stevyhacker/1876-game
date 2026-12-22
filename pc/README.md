# Montenegro 1876 for PC

[Free downloads](https://github.com/stevyhacker/1876-game/releases/tag/v1.1.0) · [Play in your browser](https://stevan.bogosavljevic.me/games/) · [3D controls](../diorama/README.md)

These are the three illustrated 2D desktop games. Each has a full edition and a separate three-stage demo. Both are free. The ordinary build works offline, with no account, launcher, advertising or purchases. Steam support is a separate build option. No partner credentials are needed to play the offline editions.

| Game | Full edition | Free demo |
| --- | --- | --- |
| **Odbrana** | 48 tower defence maps, 324 waves, nine chapters, 144 stars, vows, weekly challenge, endless watch and a map editor | **Three Watches** · defend the old mill, stone bridge and last beacon over 15 waves |
| **Katun 1876** | Three family estates with regional goals, each with a valley and a high pasture, plus a creative save | **First Summer** · graze the spring flock, make cheese on the summer pasture and trade at the autumn market |
| **Posljednji junak** · The Last Hero | 24 missions in four books, heroic replays, daily, survival and endless modes, solo and local co-op | **The Courier** · recover three letters, light the signal fires and clear the pass at Vilusi, alone or together |

## Play

Extract the entire archive to a writable location and keep its files together. Open the executable inside the extracted folder. Windows builds are unsigned x64 test packages. The optional Linux x64 builds use the same game files. The separate HTML previews can also be opened directly in a modern desktop browser. They store progress in browser storage where available. Previews do not share progress with the native packages.

| Edition key | Windows executable | Linux executable |
| --- | --- | --- |
| `odbrana` | `Odbrana.exe` | `Odbrana` |
| `odbrana-demo` | `OdbranaDemo.exe` | `OdbranaDemo` |
| `katun` | `Katun1876.exe` | `Katun1876` |
| `katun-demo` | `Katun1876Demo.exe` | `Katun1876Demo` |
| `junak` | `PosljednjiJunak.exe` | `PosljednjiJunak` |
| `junak-demo` | `PosljednjiJunakDemo.exe` | `PosljednjiJunakDemo` |

Choose **English** or **Crnogorski** on the title screen. Press **F1** for the field guide, **Esc** to go back or pause, and **F11** or **Alt+Enter** for fullscreen. Settings include separate music and effects sliders, reduced menu animation, a remapping screen and credits. Choosing a key that already has an action swaps the two. Window size and fullscreen stay on the computer.

### Odbrana

Click a building site, hover over a tower to see its range and press **1–8** to build. The first wave waits for you. **Space** calls a wave, **P** freezes combat for orders and **F** cycles through three speeds. Use **[** and **]** to cycle sites. **U** improves a tower, **T** changes priority, **R** moves a camp's rally point and **X** sells the selected building. At the final upgrade, choose a branch. Right-click a road to move the hero, or use **H** then click. **Q** fires the hero ability, **W** calls reinforcements and **E** triggers a rockfall. Zoom with the wheel, pan with a middle-button drag and press **0** to reset.

The historical 1876 route ends at Vučji do. Separate expeditions include fictional battles around Lake Skadar and Durmitor. Each new expedition can be started from a fresh profile. The larger boards have up to four approaches. The lake's shoreline stays clear of all roads and towers. Its boats draw on the [Montenegrin čun tradition](https://www.montenegro.travel/en/explore-montenegro/culture-and-tours/intangible-cultural-treasures). The alpine palette and ridges draw on [Durmitor's limestone and glacial landscapes](https://whc.unesco.org/en/list/100). See the [original history notes](../docs/istorija.md) for the wider setting. Characters, tactical routes and encounters are fictionalised.

**Map editor** saves up to 40 local drafts. Draw the main road and branches, adjust junctions, pick up to 12 waves, place sites or use automatic placement, and choose terrain, weather, difficulty, treasury and boss. Drag nodes to move them and right-click to remove one. Use **Ctrl+Z**, **Ctrl+Y** and **F5** to undo, redo and playtest. Exchange maps with Import and Export. Only validated map JSON is read. Imported or subscribed maps remain local copies. Winning an original design unlocks its publication option only when a configured Steam Workshop connection is present.

### Katun 1876

Start with grazing and gather wood, stone and hay. **B** opens construction. Click to place a building exactly where you want it, or press **Enter** for a suggested free position. Drag a building or select it and press **M** to move it. Right-click cancels. **1–7** open the activity panels. **I** opens the pantry, **Space** pauses time, **F** changes between 1×, 2× and 4×, and **H** hides the interface. Pan with **WASD**, zoom with the wheel and reset with **0**.

Choose a holding in Kuči, Durmitor or Bjelasica. Raise sheep, plant crops, assign work, add households and negotiate with Medun, Kolašin and Žabljak. Village cash, stock, demand and prices change as time passes. Improve roads and send caravans. Visit neighbours across seasons, bring gifts, arrange a wedding for an adult heir and choose the next head of the household.

Watch the forecast before leaving the valley. A wall, fountain, row of firs or campfire can avert seasonal losses. Resolve the warning before moving on. Each estate combines regional work, family succession, three households, protection and winter survival. Creative play has a separate save and lets you choose the season.

### Posljednji junak

Move with **WASD**. Attacks are automatic in 2D. The [3D edition](../diorama/README.md) uses timed strikes and parries. Hold the left mouse button to aim, right-click to set a route, **Space** to dash and **E** to rally. **M** opens the map and lets you route to an objective. **1–3** choose gifts, **R** redraws an available offer, **P** pauses and **H** hides the interface. The wheel changes zoom. A yatagan, a ledenica pistol and a džeferdar long gun each have two evolution paths. Track aim lines and explosive markers, use terrain for cover and approach shielded enemies from behind.

Choose local co-op on the campaign screen. Player two uses the **arrow keys**, **Right Shift** to dash and **Enter** to rally. The players share a screen. Keep close to help a downed partner. The daily challenge is solo.

A standard gamepad controls the solo hero. In co-op a single controller goes to player two alongside the keyboard, or two controllers drive separate heroes. The left stick moves and the right stick aims. Use **A** to dash, **X** to rally, **Y** to view orders and **Start** to pause. Use the D-pad or stick to move through menus, shoulder buttons to cycle, **A** to accept and **B** to return. Disconnecting a controller pauses active play.

## Portable browser collection

After building the renderers and artwork, run `npm run pc:previews`. Open `.artifacts/previews/index.html` to pick a game. Use **1–3** for the full games or **Shift+1–3** for their demos. The same files are in `.artifacts/1876-Play.zip`. Extract the folder before opening the index.

The same command also produces a **demo-only** collection in `.artifacts/1876-Demos.zip`. Extract it and open `demos/index.html`. The keys **1–3** launch Three Watches, First Summer and The Courier. The ZIP contains three demo HTML files, the selector and six cover images. It has no full editions.

## Linux launch

Run the named launcher from the extracted directory, for example `./Odbrana`. The same directory contains a `.bin` runtime. The launcher uses Chromium's sandbox and can select an installed root-owned Chromium or Chrome sandbox helper on systems that restrict unprivileged user namespaces. It never installs a helper, changes ownership or disables sandboxing. This is a portable test build. A host with neither user namespaces nor a suitable system helper may refuse to launch. The browser collection can still run there. See [Chromium's guide for developer builds](https://chromium.googlesource.com/chromium/src/+/main/docs/linux/suid_sandbox_development.md). The planned Steam depots target Windows x64.

## Saves

Native profiles are independent by game, edition and player. Progress does not transfer automatically between demos and full games. The default profile file is `Profiles/local/progress.json` inside the edition folder. Its parent is `%APPDATA%\Montenegro1876` on Windows or `$XDG_CONFIG_HOME/Montenegro1876` on Linux, with `~/.config` as the usual default. Close the game before copying a profile. Offline builds accept `--local-profile=Name` for another player. Names use 1–28 letters, digits or hyphens. These profiles are under `Players/Name`.

The host validates and checksums each document, saves by rename and retains a previous valid copy. A backup is restored if the current save is corrupt. A configured client uses a separate folder for the connected Steam user. The game keeps a local copy before adopting newer valid Cloud data. The newer valid document wins as a whole. There is no per-slot conflict merge. Machine display settings stay outside that file.

## Build and test

Use Node.js 24 or later and npm from the repository root. The packaging runner needs `zip`, `unzip` and `tar`. The first dependency setup and Electron runtime download need network access. The resulting games run offline.

```sh
npm ci
npm --prefix pc ci --ignore-scripts
npm run pc:verify
npm run pc:package
npm run pc:audit
```

`pc:verify` type-checks the client and simulations, generates all six self-contained HTML files, runs the campaigns and host contract tests, and stages mock Steam descriptors in a temporary test folder. It does not start a Steam client. To build and check just Odbrana and its demo, pass the same two edition keys to every step.

```sh
npm run pc:build -- odbrana odbrana-demo
npm run pc:package -- odbrana odbrana-demo
npm run pc:audit -- odbrana odbrana-demo
npm run pc:package -- --linux odbrana odbrana-demo
npm run pc:audit -- --linux odbrana odbrana-demo
```

The renderer is at `pc/dist/<edition>/index.html`. The packaging script writes runnable folders in `.artifacts/packages` and archives with SHA-256 files under `.artifacts/releases`. Package one platform at a time. Both use the shared host staging directory. The archive audit checks the actual embedded renderer against the build digest, the product identity, icons, licenses, allowed files, demo boundaries and absence of Steam binaries. The standard packages do not require a separately installed browser or Node.js.

Use the [remote testing notes](TESTING.md) for playthroughs and packaged checks. The [Steam setup guide](steam/README.md) covers artwork, the optional bridge and local depot preparation.

## Code layout

- `core` contains the shared shell, keyboard mapping, illustrated atlas, language bridge and achievement artwork.
- `odbrana`, `katun` and `junak` own the desktop scenes, campaigns, inputs and game-specific rules. They reuse the project's original Canvas, SVG, audio and simulation modules. The mobile catalog remains the default for mobile builds.
- `scripts/edition.mjs` selects the renderer and content at build time. Odbrana and Junak demos use small replacement catalogs. Katun uses the shared economy and restricts starts, travel and save loading to the First Summer route.
- `host` runs a sandboxed Electron renderer. It denies online renderer requests, arbitrary navigation, permission prompts and popups. Only the full Odbrana app receives native JSON import/export. Configured Steam calls happen in the main process.
- `store` creates the artwork and screenshots. `steam` prepares a preview-only Windows depot descriptor for an explicitly configured edition. Generated files and credentials belong outside source control.
