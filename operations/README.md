# Local rehearsal and broadcast checklist

## M6 rehearsal

Use a local staging directory for the exact release, including `site` and `site.sha256`. The site is a build artifact excluded from Git. This prototype uses desktop Chrome, Node, Playwright, shasum and ffprobe. Its WebM recording is a local test feed. No network streaming credentials are used.

```sh
node operations/host.mjs M5.5-20261227T020942Z 150 --drill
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
