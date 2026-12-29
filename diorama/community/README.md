# Odbrana 3D playtest

The full game and three-map demo use the 3D rules in `pc/odbrana/highlands.ts`. Old saves without the rules identifier resume with their original simulation. The desktop 2D edition and native apps keep their original combat rules.

## Playing

- Open **Company → Equipment**. Each hero earns a rank at 1, 3 and 6 different campaign victories. Each rank adds 4% of base health. Equip trail shoes for faster redeployment, a breastplate for health at a movement cost, or a horn for more frequent recruits. The demo includes the first three pieces of equipment.
- Upgrade a tower twice to choose its final branch. The coloured rail on the choice matches the final flag and rank pips.
- From wave three, relying on one type of defence can provoke a response. Artillery works against shielded troops, towers pick off dispersed attackers, and sending the hero to an isolated company stops infiltrators.
- Select **Rockfall** with E or a touch. Aim at a gold diamond to close the crossing for five seconds. On dry maps it brings down rocks on the road. A timer shows when movement resumes.
- At two thirds and one third health a commander prepares an order. Move the hero into the blue circle or hit the commander with Rockfall before the warning expires. Barrages delay towers, rallies heal escorts and clear slows, and charges speed up the commander.
- **Challenges** shows a daily campaign objective and the weekly contest. The daily map is accessible to new players. Bronze, silver and gold insignia unlock at 1, 3 and 7 completed days. There is no streak requirement.
- **Challenges → Standings** compares weekly results. Every player uses the same hero, weather, equipment and restrictions for a given week. Wins rank ahead of losses, then higher scores and faster times. Copy a code from a completed run with points. Another player can paste it into the same edition and verify the replay during the same week.
- **Map editor → Library → Map exchange** shares the active map. Importing a code adds a new unproved copy and leaves existing maps in place.

## Private multiplayer testing

Use Node 24 or later and the repository's installed dependencies. From the root, run

```sh
node diorama/build.mjs odbrana odbrana-demo
node diorama/community/server.mjs
```

Open [the local preview](http://127.0.0.1:1876/) in two separate browser profiles. The server listens only on IPv4 loopback. It enables the shared board and map library through a marker in the served HTML. The static downloads use only local storage and copyable codes for these features.

The preview uses an in-memory SQLite database by default. To keep data between runs, set `ODBRANA_DB` to a file in an ignored directory. The score endpoint rebuilds every submitted run with the current weekly rules. It stores the best result per anonymous browser token, week and rules version. It records a chosen alias and summary, discarding the replay. Map submissions are bounded and checked against the editor schema. The client requires a winning playtest for its share button. The server validates the map format but does not certify completion or authorship.

This preview is for trusted testers. A public service would need persistent hosting, rate limits, player identity and tools to moderate aliases and contributed content. Browser tokens do not prevent multiple entries from different profiles.

## Regression checks

After building, run the following on a runner with Chromium and Playwright installed. Set `ODBRANA_SHOTS` to an existing directory to save test images.

```sh
node --test diorama/tests/valley.test.mjs
node diorama/tests/valley-campaign.mjs
node diorama/tests/valley-browser.mjs
node diorama/tests/valley-browser.mjs --3d
node diorama/tests/odbrana-touch.mjs
node diorama/tests/odbrana-touch.mjs --3d
```

The campaign player uses legal actions and earned perks, with no gear bonuses. The browser tests use two profiles and include a replay completed from a near-final save. The 3D capture test steps individual frames for repeatability. The touch test uses the continuous game loop.

Hosted builds can report a bounded set of milestones through an existing Patch or Umami adapter after the first player action. Events carry the build, rules, map, mode, renderer and input type. They cover first action, the first cleared wave, a 10-second render sample, active time at 30, 60 and 300 seconds, roadblocks, interruptions and battle results. Demo and editor playtests are excluded. The adapter respects Do Not Track and Global Privacy Control. Standalone files do not load an analytics adapter.
