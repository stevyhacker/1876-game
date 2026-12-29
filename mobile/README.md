# Montenegro 1876 on iOS and Android

**Odbrana**, **Katun** and **Posljednji junak** install separately and keep independent saves. All three start in Montenegrin. Tap **English** in the top left of the title screen to switch languages. Tap **Crnogorski** to switch back. You can also change languages while paused. The same run stays paused and the app remembers its language after a restart.

In English, Odbrana’s cover reads **Defence** and Posljednji junak’s reads **The Last Hero**. The app icons keep their original names. **Katun** is the local name for a summer settlement in the mountains. The games preserve personal and place names in both languages.

**Igraj** means **Play** and **Nastavi** means **Resume**. The speaker controls all game audio. In the pause menu, turn off **Muzika** or **Music** to keep just the effects.

The games leave scenery behind the camera and keep the counters and controls inside the reported safe area. On Android the host sends the cutout in physical pixels, including after rotation. The web layout converts those to CSS pixels and takes the greater of that value and the browser's safe area for each edge. If a device underreports the cutout, tap **Opcije → Prostor za kameru** or **Settings → Camera clearance** to change **Auto** to **Više** or **Extra**. Each game saves its own choice. The extra space is a minimum of 56 CSS pixels at the top in portrait or 52 on both sides in landscape.

The default packages include every map, character and region. Progression still applies. They work without an account, an internet connection, ads or a store. The games use the existing Canvas and SVG art, [music](../assets/music/) and [sound effects](../assets/foley/). Each native host loads one local document containing the engine, artwork, fonts, audio and licence notices. No game website is opened.

## What’s new in 1.1.0

- **Odbrana** gives captains two orders during new campaign, vow and endless battles. Send the hero close or land a Rockfall on the captain before the countdown ends. Barrages delay towers in the marked area and rallies heal nearby troops. Existing battles and weekly challenges keep their original rules.
- **Katun** adds **Moba** in the Family panel. Each season, choose one of two tasks with a relative. The panel shows what you will earn. A resting resource must recover first. At five hearts the helper gains six years of experience.
- **Posljednji junak** adds a timed counter. When Dash glows gold just before a strike, charge or rockfall, dash to hit nearby enemies. Overlapping attacks grant one counter.

All three retain local progress and work offline.

## Touch editions

Play the same bundled game in a mobile browser or install the Android release.

| Game | Browser | Google Play |
| --- | --- | --- |
| Odbrana | [Play](https://play.bogosavljevic.me/odbrana-mobile) | [Android](https://play.google.com/store/apps/details?id=me.bogosavljevic.odbrana) |
| Posljednji junak | [Play](https://play.bogosavljevic.me/posljednji-junak-mobile) | [Android](https://play.google.com/store/apps/details?id=me.bogosavljevic.junak) |
| Katun | [Play](https://play.bogosavljevic.me/katun-mobile) | [Android](https://play.google.com/store/apps/details?id=me.bogosavljevic.katun) |

Use the included [development server](server/private.mjs) for local feature tests. The shipped browser games have no store bridge or account requirement. Device signing keys and service configuration are not needed to build the HTML.

## Playing

### Odbrana

Start with **Pohod**. Defend 30 maps from Grahovo to Vučji do. The Grahovac and Nikšić chronicles have three maps each and separate starting points. In total there are 229 authored waves, seven weather conditions and six types of boss.

- Tap a **+** to build. Time stops while choosing. Each of eight buildings has two exclusive final upgrades. Tap the hero and then the road to move. Calling the next wave early earns extra gold.
- Tap the wave count or a red road marker to pause and see who is coming. During the last wave the preview lists the remaining attackers. If you aim Rockfall or Recruits too far from the road, tap again closer to it or cancel with **×**.
- A win earns one star. Keep 14 hearts for two or all 20 for three. Every two stars give a talent point, up to eight. Refund points freely. Try four heroes and three guilds.
- After a win, replay that map under a **Zavjet** rule or try endless **Straža**. Keeping every vow in a region earns one of seven wearable seals. The **Izazov** challenge rotates on Monday at 00:00 UTC and has a fixed hero, guild, talents and unavailable building.
- The campaign, vows, weekly challenge and endless watch each have a save slot. **Nastavi** opens a picker when several runs are active. Starting a new run in the same slot asks before replacing it. A weekly save expires with its challenge.

### Katun

Start in Kuči, on Durmitor or on Bjelasica. Each region has a home village, a summer pasture and a separate family. A fourth, creative save lets you move between seasons freely.

- Tap the next task at the bottom. Graze the flock in spring, move up to the katun and make cheese, trade for winter stores, then feed the animals and light the hearth. The calendar lists each season’s requirements.
- Grow crops, queue up to three craft orders, choose breeding traits and trade with neighbours. Sending a relative on a journey takes that person away from work until they return. Choose a reply to each of eight letters and fill the family album.
- Open **Pazar** (Market) to compare prices with your coins and wool. **Trampa** (Barter) shows how much wood, stone, hay, milk and cheese you have. **Stado** (Flock) shows the year the lambs are due once you have paired the sheep.
- Select an heir under **Porodica**. An adult heir can take over after 12 years. In the ordinary course of play, the next generation takes over after 20 years if an heir is eligible. The property, flock and family history stay with the household.

### Posljednji junak

Play three books of six chapters. Drag to steer or tap the route. The hero attacks automatically. Open the objective to see the map and choose a destination.

- Tap the hero portrait to pause and inspect your powers. At level-up, check **Spojevi** (Fusions) before choosing a gift. Tapping outside the choices keeps them open.
- Each chapter has a completion star, a time target and a hidden seal. The last two can be earned on different runs. Replay cleared chapters on heroic difficulty.
- Unlock four heroes, find twelve relics, equip three at once and spend or refund stars across nine talents. Six pairs of gifts produce special combinations.
- Campaign, the three-minute **Do zore** mode, daily challenge and endless play each have their own save. The daily run uses the date in Podgorica and a shared starting kit.

## Standalone 3D apps

Odbrana 3D, Katun 1876 3D and Posljednji junak 3D have their own app identifiers, icons and local saves. Their identifiers end in `odbrana3d`, `katun3d` and `junak3d`. The games use the device language to choose English or Montenegrin on the first launch. You can change the language from the title screen. Each app includes the whole game and works offline.

Use Node 24 from the repository root. The native build bundles audio, fonts, graphics and the save bridge in each game's `mobile/dist/<id>/index.html`. It skips website analytics and network services.

```sh
npm ci
npm --prefix pc ci --ignore-scripts
npm --prefix diorama ci --ignore-scripts
npm --prefix katun3d ci --ignore-scripts
npm run mobile:3d
```

For Android 10 or later, use JDK 21 and Android SDK 36. The Gradle switch selects only the three 3D flavors. Release bundles require signing separately.

```sh
(cd mobile/android && ./gradlew -PthreeD=true assembleDebug bundleRelease lintRelease)
```

For iOS 16 or later, generate the dedicated project with `xcodegen generate --spec mobile/ios/three.yml`. Build the `Odbrana3d`, `Katun3d` and `Junak3d` schemes in `mobile/ios/Montenegro1876Three.xcodeproj`. Signing is disabled by default. For archives, provide the team's distribution identity and the matching profile per scheme.

Run the following checks on a remote Linux runner with the Playwright browsers installed. The emulator checks use the debug APKs, a disposable Android 36 image and KVM. They exercise real touch input, the privacy screen, gameplay, rotation, backgrounding and restoring saves.

```sh
for game in odbrana junak katun; do
  node mobile/three/playtest.mjs "$game" android chromium
  node mobile/three/playtest.mjs "$game" iphone webkit
done
GAME_SIZE=800x1734 GAME_DENSITY=310 bash mobile/scripts/android-emulator.sh --3d
GAME_SIZE=1280x1760 GAME_DENSITY=240 bash mobile/scripts/android-emulator.sh --3d
```

## How to build the 2D games

Use the repository root and Node 22.18 or newer. Node 24 is a good choice for the built-in TypeScript and SQLite support. No credentials are needed for the offline edition.

```sh
npm ci
npm run mobile:verify
npm run mobile:balance
```

`mobile:verify` checks TypeScript, builds all three offline documents and tests gameplay and the loopback service. `mobile:balance` checks a complete 108-star progression, all 36 vows and 156 weekly challenges with deterministic game inputs. For a single document use `npm run mobile:build -- odbrana`, `katun` or `junak`. Each output is at `mobile/dist/<id>/index.html`.

### Android

Use JDK 21, the Android 36 SDK, build tools, `zip` and `unzip`. Set `ANDROID_HOME` if the SDK is outside its standard path. The [Gradle wrapper](android/gradle/wrapper/gradle-wrapper.properties) pins its [distribution checksum](https://gradle.org/release-checksums/). The Android project targets API 36 and supports API 26 and newer with an up-to-date Android System WebView.

```sh
npm run mobile:package -- android
cd .artifacts/mobile/packages
shasum -a 256 -c android-SHA256SUMS.txt
```

This runs a clean debug build and lint for each flavour. It verifies the debug signatures, activity, app IDs, lack of permissions and the embedded content before making `1876-android.zip`. Install individual APKs on a test device with `adb -s <serial> install -r odbrana-debug.apk`, substituting the filename as needed. Updating in place requires the same debug signing key. Uninstalling removes local progress.

### iPhone and iPad

Use macOS with Xcode and XcodeGen. Targets support iOS 16 and newer and both orientations. The source of the project is [project.yml](ios/project.yml). The generated Xcode project and build outputs are ignored by Git.

```sh
npm run mobile:package -- ios
cd .artifacts/mobile/packages
shasum -a 256 -c ios-SHA256SUMS.txt
```

The command generates `mobile/ios/Montenegro1876.xcodeproj` and compiles the `Odbrana`, `Katun` and `Junak` schemes with signing disabled. It verifies the binary architecture, platform, plist, privacy manifest, asset catalogue and embedded game for each bundle.

- `1876-ios-simulator.zip` contains three Simulator applications. Use a hosted or remote Mac for iOS UI checks.
- `1876-ios-device-unsigned.zip` contains the arm64 device builds. These require provisioning and signing before installing on hardware.

On a Mac with both toolchains use `npm run mobile:package -- all`. No packaging command publishes a build. To redraw the checked-in icons, run `npm --prefix play ci` and `node mobile/scripts/icons.mjs`. The separate themed Android emblems are vector drawables.

## Test runners

Use a hosted or remote Linux runner for the browser and Android UI suites. The browser tests use Playwright with Google Chrome, WebKit and Firefox. Run `npm ci`, install the matching browser binaries on the runner, then run the following commands.

```sh
npm run mobile:build
npm run mobile:browser -- chromium
npm run mobile:browser -- webkit
npm run mobile:browser -- firefox
```

To select a subset, append the suite names. `MOBILE_LANGUAGE=en npm run mobile:browser -- webkit campaign settlement journey` plays all three campaigns in English through the visible language toggle. Use `npm run mobile:browser -- webkit language file-host` for the bilingual pause and resume checks and an isolated run from a file URL with Web Storage disabled. These three walkthroughs drive visible controls with an external animation clock. The focused save, store, audio and API suites use isolated fixtures, fake entitlement events and a private loopback server. Browser screenshots go under `proof/` and `.artifacts/preview/`.

The `display` suite checks simulated cutouts, touch alignment after an inset change and space for the iPad multitasking control. It verifies that the opening seal stays visible on a short phone and that a tap on Flock still lands there when the tablet turns. The `barter` suite selects one of two equal-price offers by accessible name in each language and verifies the change to the farm's stores.

On a Linux runner with KVM, Xvfb, xauth and Mesa llvmpipe, install the Android command-line tools, platform tools, emulator and `system-images;android-36;google_apis;x86_64`. Set `ANDROID_HOME` and prepare the three debug APKs under `.artifacts/mobile/packages`. To launch a temporary Android 16 Pixel 7 and run all three games, use either command below.

```sh
npm run mobile:emulator
GAME_SIZE=1440x3168 GAME_DENSITY=560 npm run mobile:emulator
```

The second example changes the Android display metrics. It retains the emulator's camera profile and system image. Set `GAME_SERIAL` to choose a free even port, for example `emulator-5586`. The runner refuses an occupied serial, checks the renderer and tears down its own AVD. The Ubuntu runner showed stale frames with ANGLE and emulator exits with standalone SwiftShader. This script uses Mesa OpenGL through a virtual display. Android builds keep device hardware acceleration.

The suite checks cutout geometry, saved clearance settings, both wave preview controls, accessible barter names and the landscape flock panel. It taps the lower edge of the pasture badge to catch input going to the plot underneath. It compares four openings of the Heroes sheet on the Android display. On the disposable emulator it also loads two checkpoints generated by the Junak campaign simulation, lets the installed game finish each chapter and checks the pixels across the victory title and the hit targets in the action row. It restores the earlier test save afterwards. Inspect `device/` for screenshots, renderer information and the event log.

For a manual Android UI run, install the debug APK on an isolated portrait emulator first. Use `GAME_SERIAL=emulator-5582 CHECK_ROTATION=1 node mobile/tests/device.mjs odbrana` on its runner, changing the serial and game as appropriate. The test uses real input taps, reads the debuggable WebView, backgrounds and force-stops the selected test app, then checks its restored progress. Rotation checks temporarily lock the emulator and restore its original setting. Keep these tests off personal devices.

### iOS UI tests

The [iOS playtests workflow](../.github/workflows/ios-playtests.yml) runs each game on a fresh iPhone and iPad simulator for pull requests that touch the games. You can also start it manually from Actions. Each job compares the installed bundle's game document with the build output, runs one XCUITest and keeps the named game screenshots for three days. No signing credentials or store services are required.

Use a fresh iOS 17 or newer Simulator on a Mac runner. With the Simulator booted, set `SIMULATOR_ID` to its UDID. The test project drives the installed applications by bundle ID, so these checks exercise the binaries from the archive.

```sh
unzip .artifacts/mobile/packages/1876-ios-simulator.zip -d .artifacts/mobile/simulator
for game in Odbrana Katun Junak; do
  xcrun simctl install "$SIMULATOR_ID" ".artifacts/mobile/simulator/$game.app"
done
xcodegen generate --spec mobile/ios/Tests/project.yml
xcodebuild test -project mobile/ios/Tests/Check1876.xcodeproj -scheme Playtests \
  -destination "platform=iOS Simulator,id=$SIMULATOR_ID" -parallel-testing-enabled NO \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO
```

The tests switch languages, retain extra camera clearance across a cold launch, play by touch, return from the background, restore a save and rotate the screen. They open the wave preview from both the road and the counter, graze and pair the flock, complete a barter, inspect the hero's powers and map, and dash in combat. Each test keeps screenshots in the Xcode result bundle. Run them on a clean simulator because the playthroughs create real local progress.

## Historical setting

The 1876 campaign follows the [collection’s historical notes](../docs/istorija.md). The bonus settings draw on [the account of Grahovac in 1858](https://istorijskizapisi.me/wp-content/uploads/2022/01/BRKOVIC-Stogodisnjica-bitke-na-Grahovcu.pdf) and [Nikšić in September 1877](https://wapi.gov.me/download/32ea2b1a-8668-4e51-be9f-e5337f08f624?version=1.0#page=26). Katun’s seasonal movement draws on [Montenegro’s account of izdig](https://www.gov.me/clanak/tradicionalno-sezonsko-stocarstvo-i-zivot-na-katunima-katunovanje-izdig-novo-je-nematerijalno-kulturno-dobro-crne-gore). The families, heroes, powers, routes, objectives and collectible seals are fictional.

[MIT licence for the code and original art](../LICENSE)
