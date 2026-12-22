# Desktop verification

Use a remote runner for anything that starts Chromium or a game window. Run the commands from the repository root after both dependency installs in the [build guide](README.md). Do not put signing material, real partner IDs or a Steam login on a gameplay runner.

## Simulation and package checks

```sh
npm run pc:verify
npm run mobile:verify
npm run mobile:balance
npm run play:verify
```

The first command builds all six renderers. For a faster simulation pass, use `npm run pc:test -- odbrana`, `katun` or `junak`.

- Odbrana validates road distances, screen/world transforms, wave schedules, shoreline clearances and progression. A deterministic player must earn all three stars on every story map, clear the full game's vows and reproduce scores by replaying actions. The demo has exactly 15 waves across three maps.
- Katun tests each estate from an ordinary starting inventory through its regional goals. It exercises weather, grazing, production, trade, village expansion, marriage, succession, free placement, save validation and a three-stage demo with no route to winter. Creative mode gets a separate construction check.
- Junak tests both campaigns, chapter accessibility, routes, all weapon classes, co-op and heroic clears, hidden seals, par times, revives, simultaneous defeat, interrupted runs, line of sight, telegraphs, shields and challenge modes.
- Host tests cover checksums, backup recovery, display preferences, opt-outs, failed Cloud writes, achievements, Workshop map isolation and retries, preview manifests and local SDK placement. They substitute an in-memory Steam adapter. Mock numbers and staged files live in temporary directories.
- After packaging, run `npm run pc:audit` for Windows or `npm run pc:audit -- --linux`. These commands inspect the compressed files. A local preview is comparable to a packaged renderer only when the digests match.

## Player input and layout

On a remote Linux runner with the Playwright Chromium dependencies installed, use the following commands.

```sh
npx playwright install chromium
npm run pc:ui
```

A single suite can be selected with `npm run pc:ui -- odbrana`. The tests open the packaged HTML from a file URL, use fresh profiles and check console and network activity. They clear the title canvases, simulate a context restoration, and check that both the landscape and animated foreground are repainted without resizing. They exercise keyboard reassignment, language changes, audio levels and recovery after reload. The layout sweep checks 960×590 in both languages, 1280×800, 2560×1080 and 1152×864. Additional game cases include 1920×1080 and 1024×640.

`watches.mjs`, `summer.mjs` and `courier.mjs` play the demos to their endings via public controls. `editor-ui.mjs` checks an original map, a four-road edit and an import/export round trip. `pasture-ui.mjs` follows a household through a year. `controller.mjs` injects standard Gamepad API samples for solo, keyboard plus one pad, two pads and disconnection. These are synthetic inputs. They cannot establish hardware compatibility, latency or Steam Deck support.

`steam-ui.mjs` injects an offline test bridge. It checks the store button for each demo, a restored achievement and a Workshop share after a playtest victory. It uses no actual Steam items. The terrain test uses a tiled texture, verifies projection against the input coordinates after resizing and changing levels, and simulates a lost WebGL device. It allows software WebGL in the test fixture. Normal gameplay falls back to the Canvas renderer when accelerated WebGL is unavailable. The portable launcher has a separate test after generating the artwork.

```sh
npm run pc:art
npm run pc:capture
npm run pc:previews
node pc/tests/previews.mjs
```

The launcher test extracts the full collection and demo-only ZIPs into a fresh directory, checks their exact file lists, compares each game byte for byte with the corresponding build and follows all nine links, including the keyboard shortcuts.

## Standalone Windows test

Use a private Windows x64 QA directory with Node, Playwright and `tar.exe`. Copy only the Windows ZIPs, their matching `.sha256` files, `pc/tests/native.mjs` and `pc/tests/windows.mjs` there. From that directory, run the following in PowerShell.

```powershell
node.exe windows.mjs odbrana odbrana-demo katun katun-demo junak junak-demo
```

The driver verifies each SHA-256 before extracting to `Games` and launching the branded executable. It runs each product twice with a disposable profile. Before any input and after each language reload, it samples the sky and foreground and counts red pixels in the rendered play button. These checks catch a missing landscape or brushstroke after a graphics reset. It checks the package identity, renderer isolation, absence of a Steam connection, F11, locale switching, audio preference persistence, game input and save restoration. It checks a real JSON map file on full Odbrana with the file chooser path supplied by the test. The driver does not test manual use of the system file picker.

## Standalone Linux test

Build the Linux x64 packages. Use an isolated X server on a remote runner with the graphical dependencies installed. Set `PACKAGED_ROOT` to a separate extraction directory to test a fresh copy of the archives. Otherwise the driver reads `.artifacts/packages`.

```sh
REQUIRE_SLOT=1 xvfb-run -a -s '-screen 0 1440x900x24' node pc/tests/native.mjs odbrana odbrana-demo katun katun-demo junak junak-demo
```

The driver explicitly enables the Chromium sandbox and checks the running command line for a disabled sandbox. The Linux launcher supports an installed Chromium helper and does not change system security settings. The runner must support Chromium sandboxing.

## Optional animation timing

On either runner, set the environment variable `PC_SAMPLE` to `1` before running the native driver with the three full games. It measures animation callback intervals for roughly five seconds in Odbrana’s first wave, Katun’s summer pasture and Junak’s two-player mission. The log includes viewport size, device scale, canvas acceleration, Junak terrain mode, median and 95th percentile intervals, and the number above 50 ms. The test picks the first gift offered during combat in Junak and reports how often this happened. Remote sessions and virtual displays can affect these timings. A callback count alone cannot establish the frame rate on a physical monitor.

## Before any store release

Repeat the native checks using a real partner-configured build, separate test accounts, physical gamepads, an actual Steam overlay and at least two machines for Cloud conflicts. Review every proposed territory and survey answer. See the [Steam guide](steam/README.md) for the outstanding partner work. No live Steam behaviour is asserted by the offline checks.
