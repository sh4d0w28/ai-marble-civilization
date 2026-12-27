# Evolving Wooden World

Eight equal Rapier spheres race through maple channels at 120 simulation steps per second. Each heat awards 39 points. The saved game uses `marble:evolving:v1` and a backup in this browser. A reload during the race restarts that heat. As soon as all eight finish, the save advances to the next heat, including the new course. A void earns no points. The first two failures retry with a different draw perturbation and the third restores the starter until the next season. Use one active viewer per browser profile. A blocked store leaves the session in memory.

The first season starts at seed 17. Use `&seed=87` for an isolated run. Each championship advances the seed, resets the course and starts a fresh twelve-heat standings table. New courses vary the far side of the starter and grow by one or two modules between finishes. When extensions no longer fit, the current two-junction course rebuilds the finish approach and can exchange the middle diverter for the other design. A short history of layouts prevents repeats in the same season. Previously capped saves retry construction after a successful heat. The safety hold after three voids stays in place. The course stays within 7 by 13 cells and 28 physical running modules (both blocks in each lane pair count). The collision mesh, slopes, shared ports and wall surfaces all come from grid.js. Supports and trim are scenery.

## M5.15 · Three-way junction

Even seeds in new seasons build the three-channel junction in heat two. Two tapered islands separate the left, centre and right lanes. The render mesh and physics use the same wall coordinates. The timing gate records each marble's chosen route at the midpoint. Odd seeds start with the moving guide. Later rebuilds can change either design. [Seed 6](https://stat.edushm.com/marble-civilization/?wood=evolving&seed=6) sent two racers left, five through the centre and one right in the heat-two test. Run `node evolving/trident-sweep.mjs` to repeat the ten-seed check. Traffic depends on the approach and may leave individual lanes empty.

## M5.13–14 · Branching and Streamer Mode

New championships choose from ten starting layouts. A second full split opens on the return leg by heat three or four. Each lane combines a curved narrowing and a bumper in opposite order. Seed 17 adds its second junction in heat three. A saved M5.12 season retains its original course until the championship ends.

In the regular evolving viewer, choose sound, camera and quality, then press **Streamer mode**. The viewer keeps the race board, hides controls and ignores taps and M. Hold still for two seconds or press Escape to unlock. If fullscreen is unavailable the touch lock still works. The lock follows between-heat updates within the tab. A hard refresh requires re-entry. This button controls presentation only and does not connect to YouTube.

Run `node --test --test-isolation=none evolving/*.test.js operations/resume.test.js` and `node evolving/streamer-browser.mjs` from the project root. Set CHROME to a Chromium executable if needed. The browser test substitutes a non-rendering view and advances the physics clock to exercise an update. Validate real rendering separately before broadcasting.

## M5.12 · Equal branch paths and heavier glass

A 3 × 2 splitter guides marbles onto two separate paths; each path consumes two 1 × 1 running modules on the integer grid. The 3 × 2 merger rejoins them. Both routes have the same geometric length, height change, width and mirrored resilient buttons. A lane stage shares its timing gate across the two independent blocks, but the renderer and Rapier both use the real individual lane surface meshes. The foundation supports each path separately. Invalid or incomplete split–merge chains are rejected and the physical block count stays bounded. In-progress M5.11 layouts and standings remain readable; the next championship starts the new layout.

Drop acceleration is 16 instead of 4 cell/s², launch speed and damping are increased, restitution is reduced, and paddle motion is calibrated. The fixed 120 Hz simulation, collision detection and scoring clock are unchanged. This is physical acceleration, not accelerated video playback. Across 48 matching legacy-layout heats, mean last-finisher time fell from 37.62 to 18.74 seconds and mean sampled speed doubled; every heat in both runs finished without a rescue. On two full M5.12 championships (seeds 17 and 1), all 24 heats finished unassisted, both branches carried traffic every time, and mean branch transit was 2.773 vs 2.752 seconds. Average full-heat duration was 25.05 seconds, including later extensions.

[Matched baseline](../deployment/M5.12-20261227T072722Z/pace-before.json) · [Tuned](../deployment/M5.12-20261227T072722Z/pace-after.json) · [Two complete championships](../deployment/M5.12-20261227T072722Z/branches.json). Reproduce with `node evolving/pace.mjs 48 legacy` and `node evolving/branch-sweep.mjs 2`. Local engineering checks do not establish physical-phone performance or unattended streaming. Deployment is pending.

## M5.11 · Broadcast camera and indigo wood

[Watch seed 17](https://stat.edushm.com/marble-civilization/?wood=evolving&seed=17). Look for the first close race at 4–5 seconds and the paddle wheel at 18–19 seconds. The Camera menu switches between Broadcast and Pack without a restart. Use `&camera=pack` to keep the wide race view, including on a clean feed. Both modes keep the finish and return shots.

Every 0.1 seconds, `battles.js` reads the same course progress as the standings. It prioritizes a closing pair and can also hold on a chase. Three travel-relative angles alternate. Shots last up to 3.6 seconds, followed by at least 3.5 seconds of wide coverage. A tunnel, separation or finish can end a shot early. The camera never changes the simulation. The viewer bakes the static geometry again at a change of perspective and pans within the shot.

The [Japanese Color Atlas Ukiyo-e palette](https://japanesecoloratlas.com/en/palettes/ukiyo-e-color-palette) inspired the indigo grain, pale rails, gold trim and crimson mechanisms. Marble colors stay consistent with the standings. Use `&palette=maple` independently of the camera.

Run `node evolving/broadcast.mjs` to sample heats 1 and 8 of seeds 1 through 24. Of 227 close shots, 79 included a change in the pair’s progress order. All 36,932 sampled marble centers stayed inside the framing bounds. The projection test cannot detect obstruction by scenery. Review the screenshots as well.

[Framing](../deployment/M5.11-20261227T045934Z/framing.json) · [Approach](../deployment/M5.11-20261227T045934Z/18.5.jpg) · [Pass](../deployment/M5.11-20261227T045934Z/19.jpg) · [Second angle](../deployment/M5.11-20261227T045934Z/13.2.jpg) · [Maple and Pack](../deployment/M5.11-20261227T045934Z/classic.jpg) · [Public browser test](../deployment/M5.11-20261227T045934Z/public-browser.log) · [Recording metrics](../deployment/M5.11-20261227T045934Z/media.json) · [Live update](../deployment/M5.11-20261227T045934Z/live-update.log)

## M5.10 · Finish and live updates

Tap the track to enable sound. Each cup plays one 135 ms synthesized suction pop when the animated grip closes. A brief puff of air leads into the rubber snap. The effect follows the marble in stereo and uses the shared volume limiter. It replaces the old delayed seating tap. The return and release add no further pickup sounds.

The finish uses parallel sightlines through the width of the checkerboard. Every course reserves a clear column above the last cell. Taller upstream blocks require a steeper camera, so the pickup beams rise as well. The shot stays fixed from the final approach through the last pickup. [Tunnel exit](../deployment/M5.10-20261227T044429Z/finish-6-4.jpg) · [Bowl exit](../deployment/M5.10-20261227T044429Z/finish-17-12.jpg) · [Sightline checks](../deployment/M5.10-20261227T044429Z/views.log)

The released evolving viewer polls the HTML release identifier every 30 seconds without using the browser cache. When a change is detected, the current player finishes the heat. A second viewer prepares the next heat offscreen during the return. It takes over only after drawing successfully with the expected release ID and quality setting. The outer page and audio context stay alive. A failed or slow download leaves the current player running for another heat. Seeded viewers pass their session progress directly, keeping the regular save separate.

For screen or tab capture, reload a pre-M5.10 viewer once. Add `&updates=0` to opt out. Manual inspection and local development pages do not poll. A tool capturing a specific canvas element can lose its source when the document changes. Use screen or tab capture for automatic updates. Run `node evolving/update-browser.mjs 5.11` against the local staged site for the [simulated update test](../deployment/M5.10-20261227T044429Z/update.log). The two network failures in that test are deliberate.

[Pickup times](../deployment/M5.10-20261227T044429Z/pops.json) · [Public browser check](../deployment/M5.10-20261227T044429Z/public-browser.log)

## M5.9 · Track variety and overhead pickup

The first race includes [round bumpers](../deployment/M5.9-20261227T043031Z/5.3.jpg) and a [funnel](../deployment/M5.9-20261227T043031Z/13.2.jpg). Curves and long channels have gently raised shoulders. The bumpers rebound passively. The same mesh drives the funnel surface and its lower exit. The drop keeps its existing footprint and saved game identifier. The [pickup](../deployment/M5.9-20261227T043031Z/pickup.jpg) carries the marbles [beneath the crossbars](../deployment/M5.9-20261227T043031Z/loaded.jpg) until [release](../deployment/M5.9-20261227T043031Z/reload.jpg). The transfer is animated after the finish sensor records each time.

[Compare the overhead paths](../deployment/M5.9-20261227T043031Z/trajectories.svg) of the same eight racers on seed 17. The table covers the first two heats of seeds 1–24. Every 100 ms we measured the distance from each active marble to the nearest outside rail on its current module, excluding start and finish. A gap of less than half a marble radius counted as near. Passes are pairwise reversals between successive gate orders. Lead changes use the first marble across successive gates.

| Layout | Near a rail | Passes | Lead changes | Mean duration |
| --- | ---: | ---: | ---: | ---: |
| [M5.8](../deployment/M5.9-20261227T043031Z/before.json) | 60.1% | 910 | 61 | 35.5 s |
| [30% steeper ordinary descents](../deployment/M5.9-20261227T043031Z/steep.json) | 59.0% | 907 | 52 | 30.7 s |
| [M5.9](../deployment/M5.9-20261227T043031Z/spread.json) | 25.9% | 1,535 | 110 | 37.6 s |

All 48 M5.9 comparison races finished without assistance. Slot 1 won 23 of them, so grid position still matters. Grid assignments rotate across each season. In [100 full seasons](../deployment/M5.9-20261227T043031Z/seasons.json), the guided island saw traffic on both sides in 1,098 of 1,100 heats. Three attempts needed recovery pushes, including one timeout on seed 87, heat 8. The retry succeeded.

Run `node evolving/spread.mjs evolving 48` for the current sample. Pass an earlier checkout's evolving directory under the same node_modules tree to measure it. Use `node evolving/trajectories.mjs path/to/earlier/evolving > trajectories.svg` for the overlay. [Public browser test](../deployment/M5.9-20261227T043031Z/public-browser.log) · [Automated tests](../deployment/M5.9-20261227T043031Z/full.log) · [Desktop capture](../deployment/M5.9-20261227T043031Z/media.json)

## M5.8 · Finish and return

[Watch heat one](https://stat.edushm.com/marble-civilization/?wood=evolving&seed=17) and tap the track to enable sound. The camera switches to the finish on the last approach. The checkerboard now straddles the existing timing sensor. Rapier determines the crossing time. Each marble then follows an animated pickup into the suspended maple carrier. The nine-second transfer after the last crossing includes the lift, construction and a close view of the release. The next physics world supplies the actual landing coordinates. The regular viewer and the clean feed use the same shots.

Wood audio uses short synthesized contacts. Constant speed produces no rolling sound. A significant change in speed can play one brief contact across the pack, with a 420 ms cooldown. The evolving race uses measured impact strength, skips gate clicks and soft brushes, and plays two taps during construction. There is no background loop.

## M5.7 · Moving gates and timing

[Start an isolated run](https://stat.edushm.com/marble-civilization/?wood=evolving&seed=17) to see the moving pieces immediately. Saved M5.6 layouts retain their footprint until the next championship. New courses have a three-arm paddle wheel in the first heat and gain a guided island at the first expansion. A hinged arm sweeps across part of the inlet. Rapier resolves each contact. The viewer uses the same dimensions and rotations as the bodies.

The normal viewer ranks all eight racers by their progress along the current module, then by crossings recorded at 120 Hz. Gaps compare the last gate everyone has crossed. An overtake since that gate can change the live order. The clock freezes on the winning time. After all eight finish, crossing times give way to season points and the champion after heat twelve. Use `&hud=0` to hide the board.

Across seeds 1–100 the share of plain straight, long and bridge pieces fell from 444 of 1,156 additions to 151 of 1,013. The other pieces include bends, winding channels, tunnels and splitters. Both branches carried traffic in 1,064 of 1,100 guided heats, with 4,552 and 4,248 passages.

## M5.6 · Maple foundations

The tabletop stays at grid height zero. Each turn and end bears on a pier. Straight runs can bridge up to two open cells. Adjacent piers share double-length pieces on alternating courses, and a fitted cap takes up the slope above the last whole cube. The visible portal and Rapier ceiling use the same arch profile. Decorative holes have been removed. Existing saves keep their seed, course and scores.

[Compare the same three heats](../deployment/M5.6-20261227T023125Z/comparison.jpg) and [inspect the reverse views](../deployment/M5.6-20261227T023125Z/reverse.jpg). The first row shows the public viewer and the other angles are local inspection shots. The 27-module final course for seed 17 uses 17 piers and 12 arched spans. A [44-second desktop capture](../deployment/M5.6-20261227T023125Z/media.json) includes the first construction cycle at Mobile quality. The physical P30 Pro test remains pending.

## Verification

- Run `node --test evolving/*.test.js` for module traversal, rotating draws, quality fallback, save recovery, cap and rebuild checks.
- Historical [starter results](races.json) cover 2,000 heats, 1,997 without assistance. Fork passages split 8,011 to 7,989. Slots zero and one won 1,633 races. Each color gets three of those starts per season. Single-race odds remain strongly dependent on position.
- Run `node evolving/seasons.mjs` to repeat the full-season checks. The following [historical run](seasons.json) predates M5.9. The real scoring and retry code delivered 1,200 scored heats in 1,201 attempts, 932 extensions and 100 champions. Seed 87 timed out on heat eight despite three pushes. It retried successfully. 60 seasons reached a growth limit before their last heat.
- Use `npm start` and open `/evolving/`. For a staged review, [reproduce the M5 base](#reproduce-the-m5-base) first, then run `node evolving/package.mjs M5.11-YYYYMMDDTHHMMSSZ` with a real UTC release ID. Write that ID to `captures/evo/5.11.id` and run `node evolving/browser.mjs 5.11`. The test uses a disposable Chrome profile.

## Mobile presentation

Use [clean video](https://stat.edushm.com/marble-civilization/?wood=evolving&quality=mobile&hud=0) and tap the track once for audio. The default viewer shows heat results. Move the pointer or tap to bring back quality controls. A fixed setting sets the ceiling. Sustained low frame rates step down one profile and stable playback steps back up. The debug counter measures missed viewer deadlines. Recorder output is measured separately from video timestamps.

The M5.5 [desktop test](../deployment/M5.5-20261227T020942Z/desktop.json) used Chrome on macOS at the Mobile setting for 72 seconds. The viewer delivered 2,168 frames and missed 10 deadlines including startup. The [encoded sample](../deployment/M5.5-20261227T020942Z/media.json) delivered 2,159 of 2,162 expected frames with stereo audio. Removing a second rate limit from the recorder reduced the shortfall from 1.064% to 0.139%. The camera uses a moving crop of the cached color and depth maps with full-resolution marbles. The short run covers two extensions. It cannot predict sustained phone performance.

Run `node evolving/capture.mjs 48 5.11` against the staged release. For phone acceptance, use the [diagnostic viewer](https://stat.edushm.com/marble-civilization/?wood=evolving&quality=mobile&debug=1) while capturing on the P30 Pro for an hour. Log the effective preset, missed deadlines, recorded frames, memory, device heat and battery at start, 30 and 60 minutes. Record any throttling or automatic quality changes. Phone acceptance is pending.

## M5.8 release checks

[Finish](../deployment/M5.8-20261227T041558Z/finish.jpg) · [Loaded carrier](../deployment/M5.8-20261227T041558Z/loaded.jpg) · [Return](../deployment/M5.8-20261227T041558Z/return.jpg) · [Next grid](../deployment/M5.8-20261227T041558Z/reload.jpg) · [Public browser run](../deployment/M5.8-20261227T041558Z/public-browser.log)

The [48-second clean recording](../deployment/M5.8-20261227T041558Z/media.json) at Mobile quality in desktop Chrome averaged 29.97 fps with a 124 ms maximum gap. Over the first 24 seconds of seed 17, [155 of 239 full 100 ms intervals](../deployment/M5.8-20261227T041558Z/audio.log) stayed below −60 dBFS peak in both channels. The previous release had zero such intervals. The [wood viewer checks](../deployment/M5.8-20261227T041558Z/wood.log) cover stereo output and mute. The [automated tests](../deployment/M5.8-20261227T041558Z/tests.log) include the first draw and the season rollover. The P30 Pro test is still pending.

## M5.7 release checks

[Wheel](../deployment/M5.7-20261227T040000Z/wheel.jpg) · [Guided split](../deployment/M5.7-20261227T040000Z/splitter.jpg) · [Times](../deployment/M5.7-20261227T040000Z/results.jpg) · [Public browser run](../deployment/M5.7-20261227T040000Z/public-browser.log)

A 78-second Mobile capture in desktop Chrome recorded 29.93 fps with a [0.21% frame shortfall](../deployment/M5.7-20261227T040000Z/media.json). A [concurrent capture](../deployment/M5.7-20261227T040000Z/concurrent-media.json) during other tests missed 1.32%. The [audio check](../deployment/M5.7-20261227T040000Z/audio.log) measures a quiet interval of 2.39 seconds before the first assembly taps. These are short desktop checks. The P30 Pro endurance test remains open.

## Reproduce the M5 base

For release packaging on a new machine, the validated league bundle comes from the original M5 commit. The current wood and evolving viewers are built separately. After `npm ci`, run these commands from the application root in a fresh clone. They use the same dependency lockfile as M5. Local development with `npm start` does not need this step.

```sh
base=$(mktemp -d)
git archive 2e9325532ac490c7c1a68cce0113a04c4e704a23 | tar -x -C "$base"
ln -s "$PWD/node_modules" "$base/node_modules"
(cd "$base" && node m4/package.mjs)
mkdir -p captures/evo
cp -R "$base/captures/tour" captures/
cp "$base/captures/Foundry-M5.html" captures/
shasum -a 256 captures/Foundry-M5.html
```

Expected SHA-256 is `2659652874222f0b1e0b877f62c08f48a08a0d5659331f2b319107455b472678`. The release script verifies this against the recorded season and audio checks. Keep the checks in place. Use a fresh release ID for each new staging directory.
