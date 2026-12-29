# Galop 3D · Crna Gora 1876

Race as Vuk through Grahovo at midday, Bišina at sunset, Vrbica by torchlight and Vučji do at dawn. Choose English or Montenegrin with the language button in the upper right. The game runs in WebGL 2 and keeps its race records and stable in this browser, separate from the 2D edition.

## Ride

The horse starts on the signal. Stay behind a rival to save stamina, then switch lanes before getting boxed in. Release sprint to recover. Gold horseshoes give back stamina and a third consecutive pickup gives a longer burst of speed. Watch the jump button for the gold cue. You can also steer around hay bales and water when the obstacle covers only part of the road.

| Action | Keyboard | Touch or mouse |
| --- | --- | --- |
| Change lanes | A / D or left / right | Arrows or swipe sideways |
| Sprint | Hold Shift, W or up | Hold Sprint |
| Jump | Space | Jump, tap the road or swipe up |
| Pause and resume | P or Escape | Pause and Resume |
| Sound and music | M on the title or pause screen | Speaker button and separate music control in pause |

## Modes

- **Race now** runs a six-rider race. Finish in the top three to unlock the next course. Select a course at the bottom of the title screen.
- **Watch jump** appears in the results after a clean jump. See your first clearance from the side at half speed. Close the replay or wait a few seconds to return to your results.
- **Stables** opens when you select the horse's name. Dorat has stamina, Vranac has speed and Zelenko has agility. A podium finish in Grahovo unlocks three crosses. Choose a pair to ride a horse with the average of its parents' racing traits.
- **Cup** runs all four races in order. Finishes earn 10, 7, 5, 3, 2 or 1 point. After a finish, a saved cup continues from the next course. Ties for first share the title.
- **Ghost** replays a recorded riding line without collisions. Export your best ride as a JSON file or load a friend's ride to race against it. This works offline. A ghost race can improve your time and leaves podium results alone.

## Build and verification

From the repository root with Node 24 or newer, install the root tools and the renderer shared with Katun.

```sh
npm ci
npm --prefix katun3d ci --ignore-scripts
npm run galop3d:verify
```

Open `galop3d/dist/index.html` in a WebGL 2 browser or serve the file over HTTP. It contains all code, music, effects, fonts and notices. The 3D edition reuses [Galop's](../v3/) 120 Hz race simulation, authored routes, replay format and soundtrack, plus [Katun's](../katun3d/) procedural geometry, traditional clothing and landscape tools.

The six coats use [Grab3D's Bay Horse](https://grab3d.com/models/animals/horse/) under [CC0 1.0](assets/horse.txt). The packed mesh in `assets/bay.bin` is the high-detail model prepared for Banners of the Balkans. It includes the sampled coat colours. Galop builds a 22-joint skeleton at runtime and uses the simulation's hoofbeat clock, speed, height and vertical velocity to animate each gallop, takeoff and landing. No access to another repository or asset server is required.

Other riders use the lighter `assets/bay-mid.bin` from the same source. Both horse files begin with the little-endian 16-bit vertex count. Each 12-byte vertex has three signed 16-bit coordinates in units of 1/16000, three signed normalized bytes for the normal and three sRGB bytes for colour. Little-endian 16-bit triangle indices follow.

The riders use the [CC0 human base mesh by Dan Ulrich and Blender Studio](assets/rider.txt) prepared for Banners of the Balkans. The cropped head in `assets/rider.bin` includes normals and baked occlusion. Galop adds individual faces, hair, caps and animated sashes. The clothing, head and tack share one skinned mesh per rider. The player's mount has extra mane and tail strands bound to the horse skeleton.

The renderer samples the simulation's impact and landing timers to animate the horse, rider and obstacles. Rail sections fold, hay bundles part and water splashes. Crossing times, penalties and saved rides use the original race simulation. Reduced motion disables the dust and impact particles.

On a remote runner with Playwright Chromium installed, use the following commands to exercise the built game and save screenshots under `galop3d/dist/shots/`.

```sh
node galop3d/tests/play.mjs
node galop3d/tests/play.mjs phone
node galop3d/tests/courses.mjs bridge
node galop3d/tests/poses.mjs
node galop3d/tests/replay.mjs phone
node galop3d/tests/visual.mjs comparison
node galop3d/tests/visual.mjs comparison --bench
node galop3d/tests/visual.mjs contact --bench --contact
node galop3d/tests/visual.mjs footage --movie
```

The visual test captures the opening scene and three missed jumps under `galop3d/dist/<name>/`. Movie mode exports one frame every three simulation ticks (40 frames per second of racing). Benchmark mode repeats a six-rider start at two viewport sizes and counts submitted geometry including shadows. The timings include a synchronous readback in software WebGL. Use them for comparisons on the same runner, not as a device frame rate.

The pose sheet shows eight side views across one stride followed by four jumping poses. The unit suite checks skin weights, ground contact and continuity through an entire jump. Use `node galop3d/tests/replay.mjs movie` to export the in-game slow-motion camera sequence at 60 fps to `galop3d/dist/frames/`.

## Windows and Linux x64

From the repository root, install the [desktop dependencies](../pc/) with `npm --prefix pc ci --ignore-scripts` and build the offline renderer with `npm run galop3d:build`. Run `node pc/scripts/package.mjs --3d galop` and `node pc/scripts/audit.mjs --3d galop` for Windows. Append `--linux` to both commands for Linux. The unsigned archives are in `.artifacts/diorama/releases/`. After packaging both games, use `node pc/tests/standalone.mjs` on a remote runner to test offline play.
