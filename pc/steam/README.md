# Steam integration and store material

The default build is a standalone game. It excludes the native Steam binding, API DLL, AppID, SteamPipe scripts and upload handlers. Every offline build unlocks its included content locally. No Steam purchases, partner configuration, uploads, publishing, signing or in-game payments are performed by the build scripts.

## Prepare artwork locally

Run the browser steps on the remote UI runner with the dependencies described in the [PC guide](../README.md). These commands require no partner account.

```sh
npm run pc:build
npm run pc:art
npm run pc:capture
```

The artwork generator writes to `.artifacts/steam-kit/`. The public desktop archives use offline builds and do not require partner configuration.

## Partner setup when IDs are available

1. Record a Windows AppID and depot ID for each product to be staged. Pair each free demo with its own parent. Valve describes the parent association, demos and release controls in its [demo guide](https://partner.steamgames.com/doc/store/application/demos). The three paired editions use independent content roots and saves.
2. Create a private local copy of `pc/steam/ids.example.json` in `.artifacts/ids.json`. Fill in the numeric values from the partner dashboard. Unassigned products can remain null. For a demo, supply its parent entry too. The validator rejects reused numbers, missing pairs and the sample AppID 480. This file accepts no login or API keys. Keep `workshop` false until the Odbrana Workshop has been configured.
3. Build the game, then explicitly request only the configured products. This example stages the first pair locally.

```sh
npm run pc:build -- odbrana odbrana-demo
npm run pc:package -- --steam=.artifacts/ids.json odbrana odbrana-demo
```

The root `.artifacts/steampipe` contains `content/<edition>`, `scripts/<edition>.vdf` and `output/<edition>`. Each descriptor is **preview only**. There is no SteamCMD invocation, depoting service, live branch assignment or silent upload step. The preview files describe a recursive mapping of the corresponding Windows directory. Review paths against [Valve's SteamPipe documentation](https://partner.steamgames.com/doc/sdk/uploading). Set the launch executable to the corresponding Windows filename in the [edition table](../README.md). Do not use the offline Windows ZIP or the Linux QA package as the Steam depot.

## In-game services

- **Client connection** requires the configured AppID at launch, a matching initialized client and a subscribed user. Missing or mismatched client state leaves the game playable in a distinct local profile. This fallback is intentional for offline play. This project does not implement DRM. A configured demo opens its parent store page on explicit player action.
- **Achievements** use the keys in `<edition>/achievements/definitions.json`. Enter the matching API names and icons in the partner dashboard using the [achievement guide](https://partner.steamgames.com/doc/features/achievements/ach_guide). The bridge forwards known achievements, retrying earned ones on next launch. Demos issue no achievement calls.
- **Cloud** uses the [Steam Cloud API](https://partner.steamgames.com/doc/features/cloud) with one `progress.json` per player and AppID. Configure a quota accommodating at least the 8 MiB document cap and leave headroom for updates. Avoid a second Auto-Cloud mapping to the same saves. The bridge respects client and app opt-outs, skips corrupt remote data, retains a local backup and flushes changes periodically and on exit. The edition and player folders remain separate. Test clock skew and conflicting offline sessions across two PCs with the actual partner setup.
- **Workshop** is for the full Odbrana game only. Follow the [Workshop implementation guide](https://partner.steamgames.com/doc/features/workshop/implementation) and configure the Map tag, storage and community rules. The editor validates imported JSON, ignores incomplete or invalid subscriptions and requires a win on a locally authored revision. The player confirms a private share. Each upload contains only `map.json` and a separate 768×432 PNG preview. The game retains the returned item ID, including after an interrupted update. It offers the legal terms link and opens the item in the overlay. It never publishes an item to the community automatically. The library reads installed subscriptions when opened. Test download, subscription, update and moderation with a dedicated test group before enabling the feature.

## Verification boundary

Automated tests exercise both host build modes, local SDK placement, the six VDF paths, user isolation, retries, the achievement allowlist, the demo parent link, Cloud opt-outs and the Workshop flow through mocks. These tests use only temporary sample numbers. They do not establish live entitlement, overlay, Workshop, achievement, Steam Input, Steam Deck, save sync or store readiness. Those checks need a configured client and authorized partner testing. Test physical controllers before making controller compatibility claims.
