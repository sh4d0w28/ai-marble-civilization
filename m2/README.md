# The Foundry · M2

[Watch the league](https://stat.edushm.com/marble-civilization/) · [Try the tracking test](https://stat.edushm.com/marble-civilization/follow.html) · [Full season](../captures/The-Foundry-M2.mp4) · [Portable viewer](../captures/Foundry-M2.html)

The browser draws a continuous 9:16 frame. Tap anywhere on the race or press **M** to toggle impact sounds. **Space** pauses and resumes. Try [macro cuts](https://stat.edushm.com/marble-civilization/?shot=macro) or the [overhead view](https://stat.edushm.com/marble-civilization/?shot=overhead). Add `?hud=0` to hide the graphics or `?quality=rich` to increase reflections and antialiasing. Each browser runs its own season. Keep one active racing tab per browser profile because tabs on the same origin share saves.

## How the machine works

- Rapier advances eight rolling bodies at 120 steps per simulated second. Seeded draws set the slot offsets, initial speeds, two paddle phases and speeds, and the moving post. The course has a retracting barrier, banked corners, a drop, an approach with powered rollers, a two-way divider and a merge. The finish sensor interpolates the instant each center crosses the stripe.
- A stalled racer triggers an air jet after 7.5 seconds without sufficient progress. A pulse and label mark the intervention. A containment fault or 60 seconds after release without eight finishes voids the heat. A retry uses a new seed with the same entrants and slot assignment. The league awards no points for a void.
- Nine workshop gears turn continuously. The three main wheels drive sliding blocks through fixed-length rods. The smaller wheels turn faster. Light strips and chain links move on the same clock. The scenery uses animated geometry. Only the on-course gate, rotors, walls, divider and bumper collide with the racers.
- After the finish, each ball transfers into the cup for its next starting slot. A piston lift raises the loaded carriage, which travels along the upper rails and extends the cups to load the grid. This return uses prescribed motion. During the next race the empty carriage returns to the bottom.
- The league retains the original 10, 8, 6, 5, 4, 3, 2, 1 scoring. After twelve heats, ties go to the most wins, then fastest lifetime best, then lowest racer ID. Results include heat ID, version, attempt, seed, draw, routes, checkpoints, interventions and places. The last 24 heat records and scores are stored together under `marble-civilization:foundry:v2`. On first use the game reads a same-origin v1 save and leaves it intact. A reload restarts the current unscored heat. Blocked storage leaves the game running in memory.

## Simulation evidence

[Summary](results/sweep-2000.json) · [Per-seed data](results/heats-2000.jsonl) · [Season record](results/season.json)

Across seeds 1–2,000, all eight entrants completed all seven checkpoints in every heat. 1,997 heats finished unassisted (99.85%). Three heats needed four air jets (0.15% of heats). All recovered. None were voided. Both sides of the divider were used in 1,694 heats.

| Elapsed from release | Median | 95th percentile | Maximum |
| --- | ---: | ---: | ---: |
| Winner | 14.50 s | 15.92 s | 18.10 s |
| Last finisher | 21.37 s | 23.68 s | 28.12 s |

The sweep draws a random permutation per seed to measure the course. Slots run left to right, starting with the front row. The following columns are independent distributions.

| Start slot | Wins | Share | Racer | Wins | Share |
| --- | ---: | ---: | --- | ---: | ---: |
| 1 | 1,048 | 52.40% | Ember | 248 | 12.40% |
| 2 | 29 | 1.45% | Tide | 249 | 12.45% |
| 3 | 741 | 37.05% | Honey | 258 | 12.90% |
| 4 | 78 | 3.90% | Jade | 238 | 11.90% |
| 5 | 95 | 4.75% | Iris | 258 | 12.90% |
| 6 | 2 | 0.10% | Pearl | 240 | 12.00% |
| 7 | 6 | 0.30% | Rose | 280 | 14.00% |
| 8 | 1 | 0.05% | Sky | 229 | 11.45% |

**Course balance remains open.** The first two left-side starts account for 89.45% of wins. In a fresh 12-heat season, every entrant visits all eight slots, starts three times per row and six times per side, and gets three starts total in slots 1 and 3. This distributes the advantage over a season. A single heat still heavily favors those positions. Retune the approach and gate for M4.

## Recorded season and release

The [first heat and reset](../captures/Foundry-M2-heat.mp4) take 32 seconds. The [full recording](../captures/The-Foundry-M2.mp4) contains 11,939 decoded frames at 1080 × 1920 and 30 fps, with H.264 video and AAC impact sounds. It lasts 6 minutes 38 seconds. The exporter used the standard WebGL viewer in Chrome on an Apple M3 Pro and advanced a fixed clock. This verifies offline output. M1's real-time performance result applies only to M1.

All 96 marbles finished across the twelve heats, with 39 points awarded per heat and 468 in total. Jade scored 69, Iris 67 and Tide 64. Replay in Node matched the browser finishing order for every heat. Differences in interpolated times were under one picosecond.

[Release M2-20261225T060053Z](../deployment/M2-20261225T060053Z/receipt.json) replaced M1 on the existing game path. The [public checksums](../deployment/M2-20261225T060053Z/https.json) cover both HTML pages, the license notices, the script, the stylesheet and the directory index. The server retained the prior deployment for rollback.

## Reproduce an incident

From the project root, run `node m2/probe.mjs 637` for the slowest heat. Seeds 637 and 1407 include releases near the divider. Seed 1440 includes a release near the moving post. Seed 1539 finishes with a 1.79 ms gap. The tests replay all four against the saved results. Run `node m2/probe.mjs season 12` to compare the championship heat with the browser recording.

See the [release instructions](../deployment/README.md) for the full checks. The five-person tracking test is still pending. It stores results only on the device. The automated taps test the interface. Device performance on a Huawei P30 Pro and live stream delivery remain unmeasured.
