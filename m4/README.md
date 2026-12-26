# Marble Civilization · M4

This report describes the original M4 release. See [M4.1](M4.1.md) for the current physics, controls and verification results.

[Watch the tour](https://stat.edushm.com/marble-civilization/) · [24-second comparison](../captures/M4-courses.mp4) · [Full season](../captures/The-Foundry-M4.mp4) · [Portable viewer](../captures/Foundry-M4.html)

The main URL resumes the current league. A fresh season starts on Crystal Palace. The next two heats visit The Observatory and The Foundry. This sequence repeats four times. Tap for impact sounds, press **Space** to pause or press **M** to toggle sound. The course links below start independent previews. They leave the saved league untouched and continue through the rotation.

- [Crystal Palace](https://stat.edushm.com/marble-civilization/?course=crystal) alternates releases into two transparent helical chutes. They wind around rotating crystals and converge on a shared straight with a moving post.
- [The Observatory](https://stat.edushm.com/marble-civilization/?course=observatory) spirals inward around a rotating solar model. The camera drops below the upper deck as the racers exit toward the stripe.
- [The Foundry](https://stat.edushm.com/marble-civilization/?course=foundry) retains the working gears, paddle rotors and split. The taller outside guard covers the approach through the second rotor.

## Movement and balance

All three courses use a rotating eight-cup feeder with a single outlet. A seeded index sets which cup empties first. Releases are 0.56 seconds apart. The Foundry still uses free rigid bodies in Rapier. The two new courses use rolling constraints on the swept channel surfaces. Their solver models the downhill slope, powered feed, lateral motion, ball contacts, rail rebounds and the moving post at 120 steps per second. Out-of-channel jumps are excluded by that model. The rings around the solar model are scenery.

The previous fixed front-left positions won 89.45% of races. With the new feeder each physical cup won 11.2–13.8% of races across the three sweeps. The timing of a release still matters. The first two releases accounted for 74.4% of Crystal wins, 63.4% of Observatory wins and 60.6% of Foundry wins. The final two releases never won in the Crystal sweep. In each full scheduled season, each entrant gets three starts in the first pair and at least one in every release position. Only the timing and mechanical conditions vary. No racer receives a permanent performance bonus.

## Evidence

Each row covers seeds 1–2,000. Times run from the first release. The linked JSON reports give counts for each starting cup, release rank and racer, plus regression seeds. Adjacent JSONL files contain the individual draws and results.

| Course | Unassisted | Rescued | Voided | Median winner | Median last | Slowest last |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Crystal Palace](results/sweep-crystal-2000.json) | 2,000 | 0 | 0 | 21.43 s | 27.10 s | 30.49 s |
| [The Observatory](results/sweep-observatory-2000.json) | 2,000 | 0 | 0 | 23.47 s | 29.06 s | 32.98 s |
| [The Foundry](results/sweep-foundry-2000.json) | 1,998 | 2 | 0 | 15.15 s | 22.50 s | 29.40 s |

The initial Foundry sweep stopped seven races at the outer rail. Seeds 402, 796, 812, 1349, 1488, 1613 and 1663 now run in the regression suite. The final sweep completed all 2,000 heats. The two automatic rescues occurred in seeds 104 and 1641. All 6,000 heats recorded eight unique finishers and seven checkpoints per racer.

The [recording log](results/season.json) covers 96 crossings, 468 points, 13,996 video frames and a championship for Sky with 71 points. The [audio audit](results/sync.json) checks all twelve winner cues. The 1080 × 1920 recording runs 7 minutes 47 seconds at 30 fps using fixed frame times. It includes two [photo](../captures/M4-photo-1.mp4) [finishes](../captures/M4-photo-4.mp4) and a [championship clip](../captures/M4-champion-12.mp4). It does not measure live performance on a physical Huawei P30 Pro.

## Saves and release

The tour uses the new local key `marble-civilization:tour:v4`. It imports existing Foundry league scores and history and leaves the earlier save intact. It stores separate best times under the course version. The existing league tie-break still uses lifetime best after wins. The [highlights viewer](https://stat.edushm.com/marble-civilization/?highlights) can play earlier Foundry highlights and new course clips on their original stage. Use one active racing tab per browser profile. Multi-tab write protection is planned for M5.

All 25 automated tests passed. Chrome checked three consecutive seasons with one visible track at each sample, both guided replay views, phone layout, previous scores and local highlight playback. No first-time viewer results have been collected. The [release receipt](../deployment/M4-20261225T064230Z/receipt.json) identifies the previous release and the [HTTPS checks](../deployment/M4-20261225T064230Z/https.json) cover all public files. See [deployment instructions](../deployment/README.md).
