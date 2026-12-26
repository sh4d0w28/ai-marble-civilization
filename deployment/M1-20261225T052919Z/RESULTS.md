# M1 engineering results · 25 December 2026

[Main feed](https://stat.edushm.com/marble-civilization/) · [Macro view with extra reflections](https://stat.edushm.com/marble-civilization/?shot=macro&quality=rich) · [Viewer tracking task](https://stat.edushm.com/marble-civilization/follow.html)

## Capture

Apple M3 Pro, Darwin 27.2.0 arm64, Chrome 159.0.8154.113, ANGLE Metal. The hardware H.264 encoder received the full composite with timing and positions at 1080 × 1920, 30 fps. The camera and encoder were warmed before timing. FFprobe independently counted the decoded frames.

| Run | Seconds | Submitted / encoded / decoded | Missed slots | Encoder losses | Frame interval p50 / p95 | Draw and submit p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Standard race](test-lite-race-600.json) | 600 | 18,000 / 18,000 / 18,000 | 0 | 0 | 33.3 / 37.5 ms | 5.0 ms |
| [Standard macro](test-lite-macro-16.json) | 16 | 480 / 480 / 480 | 0 | 0 | 33.4 / 37.3 ms | 5.3 ms |
| [Rich macro](test-rich-macro-16.json) | 16 | 480 / 480 / 480 | 0 | 0 | 33.4 / 37.8 ms | 5.4 ms |

The long run lasted 600.0025 seconds. No slots were missed despite frame interval jitter. The maximum interval was 44.2 ms. Draw and submit measures CPU-side timing through encoder submission, not completed GPU work. The long run used a 3.8 Mbps target. The two short samples used 10 Mbps. The rich setting also changes anti-aliasing and focus samples, so the difference cannot be attributed solely to reflections.

The first run was stopped after a landing guard issue was found. It had missed 132 slots by minute four. The final run used the corrected geometry and an explicit encoder warm-up. No single cause was isolated for the initial misses.

**Decision** — Use Rapier at 120 Hz and the angled race camera with standard glass by default. Keep the close-ups and extra reflections selectable. Only the standard configuration has sustained capture evidence. Browser capture on this Mac does not measure the Huawei, OBS or YouTube.

## Review

- All 12 Node tests passed, including three M1 tests covering the shared track geometry, rolling contacts, guard clearance, the gate, airborne descent, eight finish crossings and replay with different color orders.
- The 16-second [comparison](../../captures/M1-comparison.mp4) and individual [standard](../../captures/M1-lite.mp4) and [rich](../../captures/M1-rich.mp4) clips contain 480 frames each. Sound was added from the same physics timeline. The clips stay local.
- The phone-size review covered the pack at the gate, the airborne leader, the two bends, the finish and the overhead shot. The raised rail briefly occludes part of the pack from the side. The wide view is preferable for tracking all eight.
- The five-person test is pending. The target is at least four correct first attempts. Automated taps test the page mechanics only. Results stay in the viewer's browser.

## Production verification

Release M1-20261225T052919Z was activated at 05:36:59 UTC. This is the first installation. All five live files and the directory index matched the local SHA-256 manifest over HTTPS. A separate Chrome profile verified movement at a phone-sized viewport, synthetic group scoring and the rich macro shot at 1080 × 1920 with eight landings and eight finishes. See [activation receipt](receipt.json), [file manifest](site.sha256) and [HTTPS checks](https.json).
