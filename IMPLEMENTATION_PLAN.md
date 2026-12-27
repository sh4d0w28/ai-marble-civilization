# Marble Civilization implementation plan

**Goal** — Create a vertical, zero-player race broadcast that looks like a real tabletop machine. A viewer joining mid-race should be able to pick a favorite, follow the finish and see how the result changes a city that grows across seasons.

**Starting assumptions** — Keep eight racers, twelve heats per season and a 9:16 composition. Target 1080 × 1920 at 30 fps for the first live release. Publish each milestone to [the game URL](https://stat.edushm.com/marble-civilization/) after its engineering checks pass. Run viewer validation on the published build. Keep YouTube broadcasting separate until M7. All future thresholds below are proposed acceptance targets. Record measured results alongside each milestone before marking it complete.

## Delivery sequence

| Milestone | What viewers get | Evidence to keep | Status |
| --- | --- | --- | --- |
| M0 · The Foundry prototype | A race league that plays itself | Existing sample heat and tests | Complete |
| M1 · Visual and physics test | A convincing glass marble rolling through a real 3D mechanism | Side-by-side clip and performance measurements | Engineering passed · viewer test pending |
| M2 · Full 3D Foundry | Eight marbles race from the release gate to the finish | Full heat and simulation report | Engineering passed · published |
| M3 · Race direction | Clear leaders, impact sounds and close-finish replays | One uninterrupted season recording | Engineering passed · published · viewer test pending |
| M4 · Track rotation | Three courses that reward different routes | Course comparison and balance report | Engineering passed · published · viewer test pending |
| M4.1 · Rolling and collisions | Passing room, rigid-body physics and audible impacts | Matched races, course reports, replay and sound checks | Engineering passed · published |
| M4.2 · Woodland | Two quiet wooden paths on a dedicated stream link | Wooden path tests, portrait recording and browser audio | Engineering passed · published |
| M4.3 · The Long Way | A continuous three-tier run with eight routes | Full routing cycle, vertical video and touch playback | Engineering passed · published |
| M4.4 · Wooden Wonderland | Four decks and a visible return lift | Sixteen-route traversal, switch and lift clearance | Engineering passed · published |
| M4.5 · Materials and light | Natural grain, glass and softer shadows | Matched portrait views and render checks | Engineering passed · published |
| M4.6 · Meditative stream | Stereo movement, ambient sound, daylight and route variety | Audio, light cycle and route tests | Engineering passed · published |
| M5 · Living city | Each championship leaves a visible mark | City time-lapse and save recovery test | Engineering passed · published |
| M5.1 · Modular engine | Grid, ports, wooden pieces and four quality presets | Physical traversal and browser tests | Engineering passed · published |
| M5.2 · Modular racing | Eight rigid marbles, passing, split and merge | 2,000 seeded heats | Engineering passed · published |
| M5.3 · Construction | Validated additions and assembly animation | Five expansions and reload | Engineering passed · published |
| M5.4 · Evolution | Seeded seasons, bounded growth and rebuild | 100 seasons | Engineering passed · published |
| M5.5 · Mobile presentation | Adaptive portrait camera, sound and diagnostics | Frame times and endurance report | Desktop checks passed · published · P30 Pro pending |
| M5.6 · Maple foundations | Fixed tabletop, shared walls, open arches and a hollow tunnel | Matched views, 100 seeded seasons and physical traversal | Engineering passed · published |
| M5.7 · Splitters and timing | Guided branches, paddle wheel, live race board and contact sound | Physical branch usage, timing, sound and browser checks | Engineering passed · published |
| M5.8 · Finish and return | Close finish shot, visible lift and intermittent sound | Check the timing stripe, all eight handoffs, quiet intervals and clean feed | Engineering passed · published |
| M5.9 · Track variety | Round bumpers, banked shoulders, funnel and overhead pickup | Measure trajectories, passes and clearances, run 100 seasons | Engineering passed · published |
| M5.10 · Finish and live updates | Suction audio, clear finish views and automatic viewer updates | Check eight pops, sightlines and two simulated deployments including recovery | Engineering passed · published |
| M5.11 · Broadcast camera | Cut to close contests and improve contrast on wooden lanes | Check framing, position changes, wide view, finish priority and maple option | Engineering passed · published |
| M5.12 · Equal branch paths and heavier glass | Two independent equal-length paths; natural, approximately 2× faster rolling | Matched physical pace, lane traversal, full seasons and browser checks | Published · original screenshot check timed out |
| M5.13 · Dynamic branching | Varied approaches and a second split on the return leg | Seeded layouts and save migration | Published with M5.14 |
| M5.14 · Asymmetric paths | Opposite obstacle order and Streamer mode | Physical traversal and browser update tests | Published |
| M5.15 · Three-way junctions | Three channels and a shared exit in heat two | [Ten course seeds](deployment/M5.15-20261227T092711Z/trident.json) | Published |
| M6 · Unattended operation | A continuous feed that recovers from failures | 24-hour local recording test and recovery log | Local recovery drill passed · 24-hour test pending |
| M7 · YouTube pilot and launch | A verified vertical stream | Pilot report, launch checklist and rollback procedure | Checklist ready · pilot pending |

Build M1–M3 in order. M3 is the first complete **single-course demo**. Course design and city development can then proceed independently. Start collecting performance and recovery data early. Run M6 against the exact build and machine intended for M7.

## M0 · Establish the baseline

The current version draws 3D objects over a planar simulation. It already has seeded races, moving arms, collision sounds, a portrait feed, local scores and an offline video exporter.

- [x] Run eight racers without player input and automatically advance through twelve heats.
- [x] Show the leader, finishing order, season standings and close-finish margin.
- [x] Verify scoring, physics and save handling with nine automated tests.
- [x] Export a [sample heat](captures/foundry.mp4) at 1080 × 1920 and 30 fps with audio.

The earlier 2,000-heat simulation completed all races with a median duration of about 21 seconds. This is the comparison point for M2. The offline export does not measure live capture performance.

## M1 · Prove the look and motion

**Viewer release** — See [the motion trial](m1/README.md) and [release procedure](deployment/README.md). See [M1 engineering results](deployment/M1-20261225T052919Z/RESULTS.md). The five-person tracking test is pending.

**Goal** — Decide whether the machine looks tangible on a phone and can run smoothly while recording.

1. Keep the current Foundry available for comparison. Build a separate scene containing a short sloped brass channel, a banked turn, a moving gate and a small drop onto a lower track.
2. Use Three.js and trial a browser-compatible 3D rigid-body engine such as Rapier. Drive the geometry and collision surfaces from the same dimensions. Keep the existing fixed-step approach.
3. Build a clear glass shell with a colored core, brushed metal, dark enamel, contact shadows and studio reflections. Compare an overhead shot with a low macro angle. Test all eight colors.
4. Record the same sequence with and without expensive reflections. Log hardware, browser, resolution, frame times and encoder drops.

**Acceptance**

- [x] A 15–20 second comparison clip shows rolling, a gate impact and a visible change in elevation. Review it at phone size for clipping, floating, washed-out colors and distracting reflections.
- [ ] All eight racers remain distinguishable at race distance. At least four of five first-time viewers can follow a designated marble through the turn.
- [x] During a 10-minute local capture, fewer than 1% of output frames are dropped or missed at the target resolution and rate. Document the quality setting and machine used.

**Decision** — Choose the camera, rendering settings and physics engine before producing more track pieces. If live performance falls short, try baked lighting and simpler glass first. Keep the original course usable during experiments.

## M2 · Build one complete 3D machine

**Goal** — Make one full race exciting, physically credible and repeatable enough to test.

1. Separate [race state](m2/season.js) from [rendering](m2/shot.js) in the 3D viewer. Preserve the M0 entry point. Give each heat an ID, seed, course version, starting draw, finish events and a single scoring step. Keep the current [league rules](league.js).
2. Build a release gate, descending curves, twin rotors, a split and merge, a final obstacle, a timing stripe and a return lift. Keep racers visible through crossings. Give each mechanism a physical reset between heats.
3. Add checkpoint logging, jam detection and a visible release mechanism. If a heat cannot finish, void it and retry without awarding points. Log every intervention.
4. Run the simulation without graphics. Save slow, stuck and close-finish cases for replay and regression tests.

**Acceptance**

- [x] Over 2,000 seeded heats, at least 99.5% finish within 60 simulated seconds without a rescue. Every other heat recovers or is voided. No missing marbles, duplicate scores or endless hangs.
- [x] Median time from release to last finisher is 18–35 seconds. Report winner time, last-finisher time, rescue rate and win rates by starting lane and racer.
- [x] A recorded twelve-heat season runs without input, awards 39 points per completed heat and crowns one champion. Existing saves remain readable or have a tested migration.

**Measured results** — [M2 report](m2/README.md) · [32-second heat](captures/Foundry-M2-heat.mp4) · [Full season](captures/The-Foundry-M2.mp4) · [Deployment](deployment/M2-20261225T060053Z/receipt.json)

All 2,000 heats finished, including three with assistance. Median winner and last-finisher times were 14.50 s and 21.37 s. The recording shows all 96 finishes, 468 points and Jade as the sole champion. The two strongest slots won 89.45% of heats. Each racer gets three starts across those two slots per full season. Single-heat balance remains open for M4.

## M3 · Direct the race for a phone screen

**Goal** — Make the outcome clear even to someone who joins halfway through a muted stream.

1. Start wide, follow the leading group when it separates and lock the camera on the finish as the first marble approaches. Fall back to the wide shot if a cut would hide an overtake.
2. Buffer timestamped positions and rotations. For margins below 100 ms, replay the decisive moment in slow motion after the heat. Label the replay, show the margin and use the recorded crossing events for the result.
3. Show heat number, leader, finish lamps and championship stakes in the portrait feed. Keep the finish line clear of overlays. Give glass, wood and metal distinct impact sounds.
4. Make [the broadcast exporter](m3/record.mjs) use the same race events and camera timing as the live view. Save a local highlight automatically for close finishes and championship wins.

**Acceptance**

- [x] In 20 recorded close finishes, replay order matches scoring every time. Replays never add points or replay live scoring events.
- [ ] Four of five new viewers can identify the leader or winner within five seconds of a randomly selected muted clip at phone size.
- [x] One full season records with no obscured finishes, clipped labels or missing sound after transitions. Check the first and last heat for audio drift.

**Measured results** — [M3 report](m3/README.md) · [20 close finishes](captures/M3-replays.mp4) · [Full season](captures/The-Foundry-M3.mp4) · [Release](deployment/M3-20261225T061317Z/receipt.json)

The 20 replays preserved scoring and order. The 12-heat recording contained 96 finish crossings and 468 points. Decoded winner cues showed zero sample offset in every heat. The [five-second human test](https://stat.edushm.com/marble-civilization/follow.html?leader) awaits first-time viewers.

## M4 · Introduce course variety

**Goal** — Make consecutive races feel different while keeping viewers familiar with the rules.

1. Extract reusable track pieces and course definitions with start slots, checkpoints, materials, camera positions and finish sensors.
2. Keep **The Foundry** for moving machinery. Add **Crystal Palace** with transparent spiral chutes and converging lanes, then **The Observatory** with rotating rings and a central descent.
3. Schedule each course four times in a twelve-heat season without consecutive repeats. Store best times by course and version. Preserve historical Foundry records separately when geometry changes.

**Acceptance**

- [x] Each course passes the M2 simulation and timing checks independently. Review starting lanes outside a 10–15% win share over 2,000 heats and investigate recurring bias before release.
- [x] Three consecutive seasons rotate correctly with no stale geometry, mismatched collision surfaces or records attributed to another course.
- [ ] Each course offers a visibly different route or mechanism. A viewer can distinguish the three from uncaptioned clips.

**Measured results** — [Course report](m4/README.md) · [Uncaptioned comparison](captures/M4-courses.mp4) · [Season](captures/The-Foundry-M4.mp4) · [Release](deployment/M4-20261225T064230Z/receipt.json)

All 6,000 heats completed. Starting cups won 11.2–13.8% of races. The first two releases remain favored, so every racer gets three appearances in that pair over twelve heats. Three consecutive seasons rotated correctly. The comparison is ready for independent viewer identification.

## M4.1 · Rolling, passing and collision sounds

**Goal** — Make marbles separate cleanly and offer room to pass through the spiral chutes.

1. Use Rapier for every active racer. Keep the animated feeder before release and the lift after scoring. Match the visible and physical marble diameters.
2. Add moving bumpers in Crystal Palace. Use the same position function for rendering and collision detection. Account for rebounds that cross the merge backward.
3. Provide a visible sound control and use impact strength to distinguish glass impacts from rolling contact. Keep archived highlights and existing league standings.

**Acceptance**

- [x] Validate 2,000 starts per course under the M2 timing and completion limits and the M4 starting cup distribution check.
- [x] Compare same-chute passing and prolonged pair contact against M4 on the same 96 draws.
- [x] Check the full-season video, finish timing, score totals, touch audio, save migration and replay continuity in Chrome.

See [M4.1 measurements](m4/M4.1.md).

## M4.2 · Woodland

**Goal** — Give the meditative stream its own URL. Leave league progress and the three competitive courses intact.

1. Alternate a winding wooden channel and twin branches with a still camera, slow transitions and a water basin.
2. Use quieter, rounded glass impacts everywhere. Match the rolling sound to motion on the wooden tracks and leave out gate, post and finish cues.
3. Check 2,000 starts per wooden route, repeated transitions, browser audio, mute and league storage isolation. Verify the league recording after the sound changes.

See [Woodland verification](m4/M4.2.md).

## M4.3 · The Long Way

Three branching levels form eight combinations. [The timing report](m4/M4.3.md) covers a full cycle of the timed wooden run.

## M4.4 · Wooden Wonderland

Four paired routes reconnect through spiral bowls. A marble leaves every 20 seconds, crosses four levels in 128 seconds including the two connecting runs, then rides a paddle to the top in 32 seconds. Tests follow every color through all 16 paths and check paddle alignment and sphere clearance. The lift uses the same clock as the path sampler.

## M4.5 · Materials and light

The wooden streams use a continuous maple grain with darker growth rings, rays and small pores. Each fixed view bakes contact shading from depth and adds a diffuse window pattern. The rolling glass shader computes both refractions at an index of 1.51 and samples the background in screen space. Compare the same manual seed and time on either build, including the bend and paddle lift. The technique approximates transmitted light and does not ray trace the room.

## M4.6 · Meditative stream

The original M4 release used two rolling channels, air layers and stereo taps. M5.8 replaces those channels and air layers with intermittent contact sounds. A six-minute lighting cycle shifts the color balance. Wonderland shuffles 16 paths per color and avoids repeating a path across shuffles. Compare the 90, 270 and 450 second frames and measure stereo separation before mute.

## M5 · Give race results a lasting consequence

**Goal** — Give viewers a reason to return tomorrow and recognize what changed.

1. Associate each racer with a district. Convert race points into visible construction progress. Award one champion-colored landmark per season. Keep the racers' physical properties equal.
2. Show a short city update between seasons and a compact preview between heats. Keep construction outside the active racing area.
3. Store a durable record of completed heats and city changes with unique IDs. Migrate existing scores, retain a backup and prevent multiple browser tabs from writing to the same league.
4. Define how the skyline expands and how older districts are summarized so visual complexity stays bounded.

**Acceptance**

- [x] A 100-season accelerated run creates exactly 100 champion landmarks. A time-lapse shows the same city developing across seasons.
- [x] Restart before and after a finish, replay and season rollover. Each completed heat pays out once, including after restoring a backup.
- [x] Race outcomes for the same starting conditions are unchanged by city growth. The portrait view remains legible after 100 seasons.

**Measured results** — [Marble Harbor](m5/README.md) earned 46,800 construction points and 100 landmarks across 1,200 synthetic heats. A separate 12-heat race simulation produced identical logs with and without the city. Chrome recovered a corrupt primary save, preserved the seed and finished the next heat with 78 total build points. The 25-second study export has 750 frames at 1080 × 1920. Older league saves can only supply construction history for retained results.

## M5.1–M5.15 · Evolving Wooden World

[Feature request](marble-civilization-feature-request.md) · [Standalone viewer](https://stat.edushm.com/marble-civilization/?wood=evolving)

1. Build integer-grid modules from shared surface and collision samples. Use quarter-turn rotations, matched face ports and a configurable cell length of 10. Test every running module with a physical sphere. Offer battery, mobile, high and ultra profiles at 540, 720, 900 and 1080 portrait widths. Target 24, 30, 30 and 60 fps respectively, with ten seconds of overload before a downgrade and a minute of stability before recovery.
2. Run eight identical spheres at 120 Hz with fair rotating starting draws, the existing 12-heat scores and no preset trajectories. Require at least 99.5% unassisted completion in 2,000 seeded races. Log interventions and void failures.
3. Between successful races, add one or two validated running modules before the finish. Show assembly and preserve the seed, layout, revision, race count and standings separately from the league. Test five consecutive expansions and resumption.
4. Vary starting layouts and growth by seed. Reject unsafe, disconnected or oversized additions. Hold the last safe layout to the championship and rebuild with a new seed. Verify 1,200 heats and bounded resource usage.
5. Adapt the camera and sound to the track. Check diagnostic and clean views. Record an overtake or alternative route and the growth transition. Verify a 60-minute P30 Pro run at 720 × 1280 and 30 fps, targeting under 1% dropped frames and recording memory, thermal state and battery use. Report device checks separately when only desktop hardware is available.

6. Keep the tabletop fixed and support track sections with standard blocks, bonded walls and arched beams. Verify the hollow portal against the physical roof, test every support path and compare heats 1, 6 and 12 using [the same seed](deployment/M5.6-20261227T023125Z/comparison.jpg).

7. Make both routes usable, test the slow paddle with eight rigid marbles, measure how often both lanes carry traffic and keep the timed leaderboard out of clean captures. Verify stereo contact sounds without synthetic wind across the wood viewers. See [M5.7 results](evolving/README.md).

8. Follow every crossing at the timing stripe. Carry the marbles to their exact next slots, including after a championship. Verify that steady rolling creates no continuous sound and compare quiet intervals against the previous race recording.

9. Reduce time at the outer rails and increase gate-to-gate passing without adding random forces. Check the funnel throat, both branches, the time budget and clearance below the carrier throughout pickup and release.

10. Play a single short suction sound per pickup. Check the recorded finish for timing, level and repeated cues during the return. Check finish visibility across tall and crowded layouts. Switch releases only between heats and keep the old viewer active when a download fails.
11. Alternate the wide view with three short tracking perspectives on adjacent racers. Verify that camera selection preserves race timing and positions. Review indigo and maple under the same lighting and confirm that the finish camera takes over.

12. Add a physical splitter, two cell-aligned paths of equal length, fall and comparable timing, and a merger; keep both routes connected when the course grows. Increase the physical pace approximately twofold while preserving scoring, containment and recovery. Compare matched heats on the prior layout and run complete seeded seasons on the new route.

13. Vary the approach and insert a second complete two-lane junction by heat four. Preserve saved courses.
14. Alternate the narrowing and rail button across the two lanes. Preserve audio, touch lock and fullscreen when a new release takes over.
15. Split into three channels on even seeds. Verify all three routes on [seed 6](https://stat.edushm.com/marble-civilization/?wood=evolving&seed=6) and check the next heat after restoring progress.

## M6 · Run unattended on the intended host

See the [local recorder and recovery drill](operations/README.md) and [test evidence](operations/drills.json). The pilot worksheet covers M7.

**Goal** — Keep the game, audio and recording alive for a full day without an operator.

1. Choose the streaming machine and encoder. Serve the built game locally and launch a single authoritative instance with a process supervisor. Confirm audio resumes after a restart without a manual click.
2. Monitor the game heartbeat, last completed heat, frame delivery, encoder drops, memory, audio, disk space and restart count on a local dashboard.
3. Add a standby scene, automatic restart, saved-state recovery, log rotation and a storage limit for highlight clips.
4. Run a 24-hour local capture with scheduled browser crashes, a frozen simulation and an encoder restart. Compare the heat ledger with recorded results.

**Acceptance**

- [ ] Complete 24 hours with zero manual recoveries, lost or duplicated completed heats, or unbounded storage growth.
- [ ] Restore moving video and sound within 60 seconds of each injected failure. Log the actual downtime for each incident.
- [ ] Keep dropped or missed output frames below 1% during normal operation. Check audio sync at the start, midpoint and end with a target offset below 100 ms.

## M7 · Validate and launch the vertical stream

**Goal** — Confirm what a viewer actually sees and hears after platform encoding.

1. Once authorized, connect the chosen channel and run a two-hour private or unlisted pilot. Keep streaming credentials outside the project.
2. Check playback on two phones. Review crop, overlay placement, marble visibility, sound, buffering and reconnection. Compare the platform recording with the local output.
3. Document start, stop, fallback and rollback. Run a supervised public session after approval, then expand to continuous operation if the release criteria hold.

**Acceptance**

- [ ] Both phones show a readable portrait race, unobstructed finish and audible effects. A controlled reconnect resumes the feed with correct standings.
- [ ] The pilot report records observed interruptions, encoder health, playback quality and remaining issues. Resolve failures affecting scoring or continuous playback before public launch.
- [ ] After launch, establish a seven-day baseline for viewer watch time, returning viewers, interruption minutes and highlight performance. Use the results to prioritize the next track or camera changes.

## Later experiments

Test a weekly championship, viewer voting on the next exhibition course, automatic Shorts editing and additional worlds such as Neon District, Deep Freeze and The Volcano. Keep the zero-player loop fully functional with an empty chat. Evaluate one change at a time against the launch baseline.
