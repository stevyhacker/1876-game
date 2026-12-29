# Katun 1876 · 3D

[Play the 3D edition](https://katun.bogosavljevic.me/) · [YC Astra Games](https://astra-games.ycombinator.com/g/katun-1876-gs) · [Original browser edition](https://play.bogosavljevic.me/katun)

Take Stana's flock from the lower village to the summer pasture, trade at the market and get a family through winter. On a first visit, choose **Find the lambs** or press **Enter** to start on foot. Follow the compass to each of the three lambs, then return to the flock for three bundles of hay and two fleeces. Choose **Farm goals** to see what to do next. **Farm** goes straight to the estate. **Continue** restores an unfinished rescue. Select **Walk** at any time to search again in a new season.

## Spring on foot

The dog scouts the trail and each lamb wears a bell with a different pitch. Walk near a family member and use **Talk** or **R** to ask for a clue. After finding two lambs, follow the fishing prompt to stop on the bridge. You can also finish the rescue first and fish later. Cast, watch the float, then tap **Reel in** or press **R** as it dips. If you miss, leave the line in for another bite.

Once the lambs are safe, follow **Family supper** to the cooking fire and stir three times. The family gathers and packs two loaves for the ascent. A caught trout survives a reload. The reward is available once each spring, and fishing is optional. Select **Farm goals** to move on at any time after the rescue.

## Controls

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Switch views | V or the Walk / Farm view button | Tap Walk on the farm, or Farm in the upper right while walking |
| Look around | Drag, or Q / E on foot | Drag |
| Move | WASD, Shift to run, or click a destination | Tap the ground or steer with the left stick. Push to the gold rim to run |
| Jump or interact | J or R | Tap Jump or the nearby action with your other thumb |
| Search for lambs | Press G or click the compass to follow or stop | Tap the compass |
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

### Build targets

| Command in `katun3d/` | Output | Purpose |
| --- | --- | --- |
| `npm run build` | `dist/` | Input to the [complete browser collection](../play/README.md). The portable packer embeds the score, fonts, artwork, cues and notices into one HTML file. No tracking. |
| `npm run build:web` | `dist/` | The Cloudflare game at `katun.bogosavljevic.me`. It uses the site's existing Umami loader. |
| `npm run build:patch` | `.patch/katun/` | Only the Katun project manifest and game files. Patch provides the host SDK. |

Both hosted targets fetch sound effects as needed and start streaming music after the first playable scene. A small tap sound is embedded. For Patch, low and medium quality constrain pixel density, shadows and lighting effects at startup and during play. Hardware under sustained load can step down further. Build the portable collection before the web target because both use `dist/`.

### First-minute analytics

Each event is emitted at most once per page. Patch uses its own `patch.track` API. The website uses the existing Umami client on the exact game origin. The game respects Do Not Track and Global Privacy Control. No new tracking service, persistent player identifier, save contents or raw inputs are sent. If analytics is unavailable gameplay continues.

| Event names, all prefixed with `katun_` | Meaning |
| --- | --- |
| `menu_ready`, `start_selected`, `gameplay_ready` | Usable title screen, entry into the chosen mode, first rendered game scene. Compare `elapsed_ms` to separate startup from time spent choosing. |
| `first_action`, `first_lamb`, `rescue_complete`, `farm_view` | First in-game control category, first rescued lamb, reward and first farm overview. |
| `goal_selected`, `first_goal`, `spring_complete`, `season_advanced` | A deliberate selection in Estate, a newly completed objective, all first-spring goals and first season transition. The flock can graze on its own, so a completed goal can precede selection. |
| `performance_sample`, `context_lost` | Frames per second and share of sampled frames over 50 ms during the opening five seconds, and first WebGL context loss. |
| `visible_30s`, `visible_60s`, `early_exit` | 30 and 60 seconds of visible gameplay, excluding gaps over one second, and a best-effort page hide in the first minute after navigation. These measure exposure, not continuous input. |

Compare first-time starts with first-time starts by build, input layout and quality. `play_ms` starts with the first game scene. The time until the first objective can be compared with the first 30 seconds of the page using `elapsed_ms`. Players leaving before the game loads cannot send an in-game event. Use Patch's overall plays as a separate reference and check event coverage first.

Stana and the flock animate from distance travelled. In walk view, the legs follow the ground, a jump interrupts the footstep rhythm and the pail swings as Stana turns. Rescued lambs follow points interpolated by distance along her trail. Run `node --test katun3d/tests/stride.test.ts` from the repository root to check foot placement, landing cues, flock spacing and model geometry.

## Remote checks

Run the Playwright scripts on a hosted or remote runner with browsers installed and the build present. These use an ephemeral HTTP server on the runner unless `LIVE` is set.

```sh
npm run build:patch
KATUN_DIST=.patch/katun/dist node tests/adaptive.mjs
KATUN_DIST=.patch/katun/dist node tests/opening.mjs phone
npm run build:web
FUNNEL=web node tests/opening.mjs phone minute
node tests/year.mjs
BROWSER=webkit node tests/year.mjs phone
node tests/trail.mjs
node tests/trail.mjs frozen
node tests/controls.mjs
node tests/touch.mjs
node tests/phone.mjs
node tests/supper.mjs
node tests/supper.mjs phone
BROWSER=webkit LOCALE=sr-Latn-ME node tests/phone.mjs
node tests/layout.mjs 320x680 393x852 844x390 1280x760 1920x850
node tests/performance.mjs
node tests/preview.mjs
```

The Chromium touch test checks simultaneous steering, looking and jumping, gesture cancellation, lamb rescue, camera controls, resource collection and confirmed building placement. The phone layout test rotates through phone and tablet sizes with simulated safe areas. It checks control hit targets, overlap and resource visibility. Set `PHOTOS=320,400,834` to save screenshots at those widths. For GPU measurements use `HARDWARE=1 CHANNEL=chrome` on a GPU-equipped runner. Inspect `shots/katun-3d.jpg` and copy it to `katun3d/katun-3d.jpg` before rebuilding when the cover changes.

The hosted-event test intercepts the Umami ingest endpoint before any request can leave the test browser. For an official Patch event trace, run `pch dev stevanbg/katun .patch/katun/dist --trace-events --no-push --json` and point the remote runner's `LIVE` at the loopback server with `?test=1`. Run `FUNNEL=patch node tests/opening.mjs minute`. Check accepted events in the CLI log.

## Isolated release

For the live site, run `npm run build:web` from `katun3d/` after preparing any portable download. The older `node ../play/katun-3d.mjs` entry point performs the same build. Run `node publish.mjs --dry-run` to compare the Cloudflare CLI output with the local build and check the host, asset types and file hashes. With release authorization, `npm run deploy` repeats the checks and publishes that exact output to `katun-1876-3d`. It has a single custom domain and no routes on the collection host.

Run `node check-live.mjs` to verify the deployed files. On the remote browser runner, use `LIVE=https://katun.bogosavljevic.me/ node tests/live.mjs` to check an anonymous visit, audio download, a lamb rescue, gathering, construction and save recovery. With the same environment variable, `node tests/embed.mjs` also checks a gallery frame with and without storage access.

## Windows and Linux x64

From the repository root, install the [desktop dependencies](../pc/) with `npm --prefix pc ci --ignore-scripts` and build the offline renderer with `npm --prefix katun3d run build`. Run `node pc/scripts/package.mjs --3d katun` and `node pc/scripts/audit.mjs --3d katun` for Windows. Append `--linux` to both commands for Linux. The unsigned archives are in `.artifacts/diorama/releases/`. After packaging both games, use `node pc/tests/standalone.mjs` on a remote runner to test offline play.
