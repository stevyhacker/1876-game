# Katun 1876 · 3D

[Play the 3D edition](https://katun.bogosavljevic.me/) · [YC Astra Games](https://astra-games.ycombinator.com/g/katun-1876-gs) · [Original browser edition](https://play.bogosavljevic.me/katun)

Take Stana's flock from the lower village to the summer pasture, trade at the market and get a family through winter. Choose **Walk** on the title screen to enter the valley on foot. The compass helps you bring three lambs home each season. Returning them awards three bundles of hay and two fleeces in campaign mode.

## Controls

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Switch views | V or the Walk / Farm view button | Tap Walk on the farm, or Farm in the upper right while walking |
| Look around | Drag, or Q / E on foot | Drag |
| Move | WASD, Shift to run, or click a destination | Tap the ground or steer with the left stick. Push to the gold rim to run |
| Jump or interact | J or R | Tap Jump or the nearby action with your other thumb |
| Search for lambs | Click the compass to follow or stop | Tap the compass |
| Manage the farm | Select a resource or building, or drag to relocate | Tap a resource to gather. Tap a building and choose Move to relocate it |
| Build | Select a plan and place it, or press Enter for a suggested site | Tap or drag to preview, then tap Place. Auto place accepts the suggestion |
| Pause or change speed | Space, F | Tap pause or cycle the speed through 1×, 2× and 4× |
| Goals and tools | Use the toolbar or number keys | Estate opens goals. More opens family, flock, craft, journal, pantry, weather and guide |
| Pan, zoom and fit | Right-drag, wheel, 0 | Two-finger drag, pinch, percentage button |
| Hide the interface | H | Camera while walking, or More → Hide controls on the farm. Tap the scene to restore |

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
node tests/phone.mjs
BROWSER=webkit LOCALE=sr-Latn-ME node tests/phone.mjs
node tests/layout.mjs 320x680 393x852 844x390 1280x760 1920x850
node tests/performance.mjs
node tests/preview.mjs
```

The Chromium touch test checks simultaneous steering, looking and jumping, gesture cancellation, lamb rescue, camera controls, resource collection and confirmed building placement. The phone layout test rotates through phone and tablet sizes with simulated safe areas. It checks control hit targets, overlap and resource visibility. Set `PHOTOS=320,400,834` to save screenshots at those widths. For GPU measurements use `HARDWARE=1 CHANNEL=chrome` on a GPU-equipped runner. Inspect `shots/katun-3d.jpg` and copy it to `katun3d/katun-3d.jpg` before rebuilding when the cover changes.

## Isolated release

For the live site, run `node ../play/katun-3d.mjs` once from `katun3d/` after building and preparing any offline download. It adds the collection’s web analytics to the browser edition. Run `node publish.mjs --dry-run` to compare the Cloudflare CLI output with the local build and check the host, asset types and file hashes. With release authorization, `npm run deploy` repeats the checks and publishes that exact output to `katun-1876-3d`. It has a single custom domain and no routes on the collection host.

Run `node check-live.mjs` to verify the deployed files. On the remote browser runner, use `LIVE=https://katun.bogosavljevic.me/ node tests/live.mjs` to check an anonymous visit, audio download, a lamb rescue, gathering, construction and save recovery. With the same environment variable, `node tests/embed.mjs` also checks a gallery frame with and without storage access.
