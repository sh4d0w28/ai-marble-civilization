# Local rehearsal and broadcast checklist

## M6 rehearsal

Use a local staging directory for the exact release, including `site` and `site.sha256`. The site is a build artifact excluded from Git. This prototype uses desktop Chrome, Node, Playwright, shasum and ffprobe. Its WebM recording is a local test feed. No network streaming credentials are used.

```sh
node operations/host.mjs M5.15-20261227T092711Z 155 --drill
```

Open [the monitor](http://127.0.0.1:5196/monitor) during the test. It binds to loopback only. The [standby view](http://127.0.0.1:5196/standby) is a separate source for the operator. The monitor flags a failure. A broadcast mixer still needs to switch to standby. The game recorder sees only the WebGL canvas and its Web Audio output. It never opens a microphone or desktop capture.

One supervisor owns the port. It checks simulation time, frame deadlines, recorder writes, audio and memory every second. A stalled feed restarts in a new browser. Each committed result writes a snapshot and an event log under `captures/host-drill`. The last committed heat determines what to resume. A crash in the middle of a heat repeats that heat from its start. The browser and host cannot atomically commit together. Compare the heat ledger with video before accepting a soak. The short test closes the dedicated Chrome instance, suppresses animation requests and stops the recorder in turn. Recovery time ends when the game is moving, audio is nonzero and a new recording has bytes. It does not measure player reconnect delay.

Omit `--drill` to record normally under `captures/host-local`. Send Ctrl+C to finish the current clip. The most recent 1.9 GB of one-minute segments plus the active segment are retained. Oldest generated clips in that directory are removed first. Keep evidence elsewhere. Logs rotate at 32 MB. Startup verifies the local site hashes. The recorder checks free space at each segment and stops below 1 GB. Use `node operations/media.mjs captures/host-drill/*.webm` to inspect saved packets. An interrupted final packet can be missing after a crash.

For the full rehearsal use 86400 seconds on the chosen host. Preserve start, midpoint and end segments before rotation, and compare visible gate or finish events with the audio waveform. Keep offset below 100 ms. Check uninterrupted intervals separately from injected outages, require under 1% missing output frames and under 60 seconds per recovery. Preserve CPU, memory, temperatures, encoder health and all heat IDs. The short drill cannot certify these conditions.

## M7 pilot worksheet

Pending channel authorization and M6 acceptance. No stream has been sent to YouTube.

1. Record the chosen channel, visibility, build ID, encoder, resolution, frame rate and intended start time. Keep secrets in the encoder's secure settings. Check the local capture and select standby before connecting.
2. Start a two-hour private or unlisted test after approval. Switch to the game once sound and motion are confirmed. Inspect two physical phones. Record cropping, readability of the branch and finish, audible rolling, buffering, and playback delay on both.
3. Note the last scored heat, disconnect the test feed once, reconnect and check the next result. Log the interruption length, encoder warnings and differences between local video and platform replay.
4. On failure switch to standby, end the platform event and stop the encoder. Preserve the ledger. Restore the last verified release using the [deployment procedure](../deployment/README.md). Confirm its hashes and local audio before reconnecting.
5. Stop the test and archive its recording and observations. Resolve scoring or continuity failures before an approved supervised public session. Track watch time, returning viewers, interruption minutes and highlight performance for the first seven days.

## Rehearsal results

[Two short drills](drills.json) on macOS used M5.5. In the first run the host committed heats 1, 2 and 3 once each, recovering in 3.814 seconds from browser closure, 8.448 seconds from a frozen simulation and 4.154 seconds from recorder shutdown. The shorter follow-up resumed at heat 4 after adding packet counts and removing the redundant capture rate limit. The deliberately closed browser left a truncated WebM tail. Partial clips can still contain decodable frames. The recorder produces separate files across a failure and the standby page is available to the operator. Continuous output during a failure remains unverified.

## M6 checkpoint verification

The local recorder pins the staged build with `updates=0` so a browser handoff cannot strand its canvas capture. Public viewers can still update between heats. Before accepting heat events, the supervisor compares the running release (when available), seed, next heat, attempt, revision and course layout with the staged release and saved checkpoint. A mismatch stops the rehearsal and preserves the checkpoint. Inspect the event log and restore the matching game build before retrying. Run `node --test operations/resume.test.js` to exercise checkpoint handling. The browser recovery drill and endurance run remain separate tests.


## M6.0–3 local recovery

- **M6.0** runs the staged viewer and checks its release before accepting results. Set CHROME to a specific browser executable if needed. The host can use system Chromium on Linux.
- **M6.1** replaces a closed browser or frozen simulation and checks the saved state before recording resumes. An unfinished race restarts at the beginning of that heat.
- **M6.2** starts a new recording segment when the encoder stops and the game and audio are healthy. A stalled game, silent audio context or missing recorder writes trigger a browser restart.
- **M6.3** flushes each checkpoint before renaming it into place. Identical redeliveries are ignored. A skipped heat, unexpected attempt, invalid finish order or changed standings on a void stops the host. Each launch checks the release, heat, course, seed, revision, attempt and available score data.

For a local diagnostic without GPU rendering run `node operations/host.mjs M5.15-20261227T092711Z 155 --drill --light-drill`. It uses seed 6, the source checkout's game logic, a separate timestamped capture directory and a 180 × 320 test canvas. Use the checkout corresponding to the staged release. This test does not measure the production WebGL output. The operator still controls the external standby scene. For production qualification use the packaged viewer without the light flag.

Run `node operations/check-drill.mjs captures/host-drill` after a short drill, substituting its timestamped directory for a lightweight run. The checker reads the most recent complete session, verifies each injected recovery and reconciles the next heat against the checkpoint. For sessions starting at heat one it independently replays the results and compares the final standings. Preserve a copy of the capture directory before running a new test if you need historical checkpoints.

The [M5.15 diagnostic](../deployment/M5.15-20261227T092711Z/recovery.json) uses the lightweight canvas. A forced browser closure left a truncated WebM tail that FFprobe could still read. Recovered recordings are separate files. A continuous public output through a failure remains unverified.

The initial M5.15 light drill saw a fourth, unscheduled restart. The supervisor now reports failure causes separately, and the recorder requests periodic data flushes. In the repeat drill the only restarts were the three injected faults. Browser, simulation and encoder recovery took 8.117, 12.044 and 2.812 seconds respectively. Replaying the four completed heats independently matched the saved standings. A single repeat cannot rule out intermittent failures.
