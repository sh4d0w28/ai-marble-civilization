# The Foundry · M3

[Live league](https://stat.edushm.com/marble-civilization/) · [Photo finish demo](https://stat.edushm.com/marble-civilization/?demo) · [Saved highlights](https://stat.edushm.com/marble-civilization/?highlights) · [Five-second test](https://stat.edushm.com/marble-civilization/follow.html?leader)

The browser draws the portrait feed. Tap the race or press **M** to toggle sound. Press **Space** to pause. Each device runs a local season. Use a single racing tab per browser profile because same-origin tabs share the save. The demo uses seed 33 and leaves league saves untouched. Its opening race ends with Tide beating Sky by 53.2 ms. The replay begins about 23 seconds after the start.

## Race direction

The director starts on the grid and opens to a wide track view. A separated pack can trigger closer views at the drop and through the split. Camera choices run at the same 120 Hz as the race. Each close view checks the projected positions of contenders within 2.2 track units of the leader. If one would leave the safe area, the camera returns to the wide shot for the rest of the sector. The finish camera locks at the final bend. The scoreboard shows the leader, then winner, eight finish lights and the top two in the title race entering that heat. The return lift shows updated standings. Glass, wood and metal have separate synthesized impact sounds.

For margins below 100 ms, a 96-sample buffer supplies positions and orientations to a separate replay scene after the heat. The viewer plays at one-sixth speed, holds on the winner for 1.2 seconds, then resumes the mechanical reset. The scoreboard uses the recorded crossing order. Sound and live scoring stay paused during the replay.

Up to five close or championship highlights stay in local storage on the current browser and origin when space allows. These are pose data rendered on demand. A championship clip shows the decisive heat's finish and identifies the champion, who can differ from the heat winner. The [offline exporter](record.mjs) writes MP4 clips for both types of highlight. No viewer results or media are uploaded by the game.

## Evidence

- The [season recording](../captures/The-Foundry-M3.mp4) contains 11,994 frames at 1080 × 1920, 30 fps, for 399.8 seconds. The [season data](results/season.json) include 96 finish positions, camera cuts and all 12 scoring records. The [finish contact sheet](../captures/m3-grid.jpg) shows the twelve winning crossings. Tide scored 71 points and Pearl scored 64.
- The [photo finish](../captures/M3-photo-1.mp4) and [championship](../captures/M3-champion-12.mp4) clips were cut from the same export. The [audio audit](results/sync.json) compares the rendered samples with decoded AAC. Peak correlation occurred at zero sample offset for all twelve winner cues. The longest interval from an interpolated crossing to its first displayed frame was 32.86 ms.
- The [20-replay reel](../captures/M3-replays.mp4) has 3,240 decoded frames. The [replay audit](results/replays.json) covers margins of 4.15–96.82 ms. For every frame the recorder checked the top two, margin, one result, 39 points and an unchanged live sound-event count. The reel is silent.
- All 20 automated tests passed. Chrome verified the portrait layout, moving flywheel, rich render, two viewer exercises and highlight storage. The [release receipt](../deployment/M3-20261225T061317Z/receipt.json) and [public checksums](../deployment/M3-20261225T061317Z/https.json) identify the published files.

The offline renderer advances the same viewer at fixed output times. Its frame count does not measure real-time performance on a physical Huawei P30 Pro. The single-heat starting bias documented in [M2](../m2/README.md) remains open for M4.

## Human check

Open the [muted test](https://stat.edushm.com/marble-civilization/follow.html?leader) on a phone. Each of five different first-time viewers watches one random five-second clip and picks the last leader or winner they saw. Pass the same device to the next person. The target is four correct responses. The score stays in that browser. Synthetic tests of correct and incorrect choices do not count toward the human result. The earlier [tracking exercise](https://stat.edushm.com/marble-civilization/follow.html) is separate.

See [release steps](../deployment/README.md) for build, recording and verification commands.
