# Evolving Wooden World

Eight equal Rapier spheres race through maple channels at 120 simulation steps per second. Each heat awards 39 points. The saved game uses `marble:evolving:v1` and a backup in this browser. A reload during the race restarts that heat. As soon as all eight finish, the save advances to the next heat, including the new course. A void earns no points. The first two failures retry with a different draw perturbation and the third restores the starter until the next season. Use one active viewer per browser profile. A blocked store leaves the session in memory.

The first season starts at seed 17. Use `&seed=87` for an isolated run. Each championship advances the seed, resets the course and starts a fresh twelve-heat standings table. New courses vary the far side of the starter and grow by one or two modules between finishes. After 32 rejected candidates, growth pauses for the rest of the season. The course stays within 7 by 13 cells and 28 running modules. The collision mesh, slopes, shared ports and wall surfaces all come from grid.js. Supports and trim are scenery.

## Verification

- Run `node --test evolving/*.test.js` for module traversal, rotating draws, quality fallback, save recovery, cap and rebuild checks.
- [Starter results](races.json) cover 2,000 heats, 1,998 without assistance. Fork passages split 8,011 to 7,989. Slots zero and one won 1,994 races. Each color gets three of those starts per season. Single-race odds remain strongly dependent on position.
- Run `node evolving/seasons.mjs` for [100 seeded seasons](seasons.json). The real scoring and retry code delivered 1,200 scored heats in 1,201 attempts, 900 extensions and 100 champions. Seed 87 timed out on heat eight despite three pushes. It retried successfully. 68 seasons reached a growth limit before their last heat.
- Use `npm start` and open `/evolving/`. For a staged review, build the M5 base first, then run `node evolving/package.mjs M5.5-YYYYMMDDTHHMMSSZ` with a real UTC release ID. Write that ID to `captures/evo/5.5.id` and run `node evolving/browser.mjs 5.5`. The test uses a disposable Chrome profile.

## Mobile presentation

Use [clean video](https://stat.edushm.com/marble-civilization/?wood=evolving&quality=mobile&hud=0) and tap the track once for audio. The default viewer shows heat results. Move the pointer or tap to bring back quality controls. A fixed setting sets the ceiling. Sustained low frame rates step down one profile and stable playback steps back up. The debug counter measures missed viewer deadlines. Recorder output is measured separately from video timestamps.

The [desktop test](../deployment/M5.5-20261227T020942Z/desktop.json) used Chrome on macOS at the Mobile setting for 72 seconds. The viewer delivered 2,168 frames and missed 10 deadlines including startup. The [encoded sample](../deployment/M5.5-20261227T020942Z/media.json) delivered 2,159 of 2,162 expected frames with stereo audio. Removing a second rate limit from the recorder reduced the shortfall from 1.064% to 0.139%. The camera uses a moving crop of the cached color and depth maps with full-resolution marbles. The short run covers two extensions. It cannot predict sustained phone performance.

Run `node evolving/capture.mjs 72` against the staged release. For phone acceptance, use the [diagnostic viewer](https://stat.edushm.com/marble-civilization/?wood=evolving&quality=mobile&debug=1) while capturing on the P30 Pro for an hour. Log the effective preset, missed deadlines, recorded frames, memory, device heat and battery at start, 30 and 60 minutes. Record any throttling or automatic quality changes. Phone acceptance is pending.
