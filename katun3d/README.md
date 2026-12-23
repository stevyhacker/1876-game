# Katun 1876 · 3D

[Play the 3D edition](https://katun.bogosavljevic.me/) · [YC Astra Games](https://astra-games.ycombinator.com/g/katun-1876-gs) · [Original browser edition](https://play.bogosavljevic.me/katun)

Take Stana's flock from the lower village to the summer pasture, trade at the market and get a family through winter. Choose **Walk** on the title screen to enter the valley on foot. The compass helps you bring three lambs home each season. Returning them awards three bundles of hay and two fleeces in campaign mode.

## Controls

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Switch views | V or the Walk / Farm view button | Tap the view button |
| Look around | Drag, or Q / E on foot | Drag |
| Move | WASD, Shift to run, or click a destination | Thumbstick or tap the ground |
| Jump or interact | J or R | Jump or nearby action button |
| Search for lambs | Click the compass to follow or stop | Tap the compass |
| Manage the farm | Select a resource or building, or drag to relocate | Tap or drag |
| Build | Select a plan and place it, or press Enter for a suggested site | Tap a location or the suggestion button |
| Pan, zoom and fit | Right-drag, wheel, 0 | Two-finger drag, pinch, percentage button |
| Hide the interface | H | Expand icon |

English and Montenegrin are available on the title screen. Progress is stored in this browser on this host, independently of the desktop profiles and original web game. Clearing site data erases these saves. When the browser blocks storage, the menu shows **Session only**. Progress lasts until you close or reload the page. Open the direct link with storage allowed to save or change languages.

## Development

Use Node 24 or newer. From the repository root, install the root tooling and then the renderer.

```sh
npm ci --ignore-scripts
cd katun3d
npm ci --ignore-scripts
npm run verify
```

The browser build targets the full desktop campaign. `build.mjs` imports `pc/katun/main.ts`, keeps the desktop estate, family, weather, trading, progression, save and language systems, and supplies a different view, cover, guide and footsteps at bundle time. The build adds a guarded session flag and a rescue callback to the browser controller to process rewards and save even when the farm clock is paused. It uses no native runtime. No original desktop files need editing.

The title, farm and walk views share a procedural world. The farm uses a long perspective lens for an isometric look. Walk mode keeps its wider field of view. The shadow maps, light shafts and surface relief use WebGL 2. The software fallback draws the terrain and models with simpler lighting. The share image comes from the title screen.

`surfaces.ts` generates the tileable relief and a map of ground shade, worn soil and lamplight. Set `Brush.finish` for a material before emitting its vertices. When a building moves, `Fields` restores the base terrain map and reapplies the current plots. Keep scenery randomness independent of the detail setting so switching renderers preserves collisions and navigation.

The output in `dist/` includes the soundtrack, fonts, code and notices. Only this directory goes to Cloudflare. The [complete browser collection](../play/README.md) also embeds this build in a single local HTML document.

Stana and the flock animate from distance travelled. In walk view, the legs follow the ground, a jump interrupts the footstep rhythm and the pail swings as Stana turns. Rescued lambs follow points interpolated by distance along her trail. Run `node --test katun3d/tests/stride.test.ts` from the repository root to check foot placement, landing cues, flock spacing and model geometry.

## Remote checks

Run the Playwright scripts on a hosted or remote runner with browsers installed and the build present. These use an ephemeral HTTP server on the runner unless `LIVE` is set.

```sh
node tests/year.mjs
BROWSER=webkit node tests/year.mjs phone
node tests/trail.mjs
node tests/trail.mjs frozen
node tests/controls.mjs
node tests/touch.mjs
node tests/layout.mjs 320x680 393x852 844x390 1280x760 1920x850
node tests/performance.mjs
node tests/preview.mjs
```

The Chromium touch test checks the thumbstick, a jump, the first rescue, phone rotation, pinch and fit. For GPU measurements use `HARDWARE=1 CHANNEL=chrome` on a GPU-equipped runner. Inspect `shots/katun-3d.jpg` and copy it to `katun3d/katun-3d.jpg` before rebuilding when the cover changes.

## Isolated release

Run `node publish.mjs --dry-run` to compare the Cloudflare CLI output with the local build and check the host, asset types and file hashes. With release authorization, `npm run deploy` repeats the checks and publishes that exact output to `katun-1876-3d`. It has a single custom domain and no routes on the collection host.

Run `node check-live.mjs` to verify the deployed files. On the remote browser runner, use `LIVE=https://katun.bogosavljevic.me/ node tests/live.mjs` to check an anonymous visit, audio download, a lamb rescue, gathering, construction and save recovery. With the same environment variable, `node tests/embed.mjs` also checks a gallery frame with and without storage access.
