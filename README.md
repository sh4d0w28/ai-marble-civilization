# Marble Civilization

The Foundry began as an autonomous marble league for a vertical screen. Eight marbles compete over twelve heats. There is no player input and no account or server-side storage.

See the [implementation plan and milestone goals](IMPLEMENTATION_PLAN.md) for the path from this prototype to an unattended vertical broadcast.

## M5.1–M5.15 · Evolving Wooden World

[Open the three-way course](https://stat.edushm.com/marble-civilization/?wood=evolving&seed=6). Watch heat two for the three channels and heat three for the second full split. Seeded viewing leaves saved progress alone. To prepare the browser for capture, enable sound and press **Streamer mode**. Hold for two seconds or press Escape to unlock. This does not start a YouTube broadcast.

[Open the new track](https://stat.edushm.com/marble-civilization/?wood=evolving) or use [local development](http://127.0.0.1:5179/evolving/). Select Auto, Battery, Mobile, High or Ultra. Add `&debug=1` for measurements or `&hud=0` for a clean feed. Tap the track to toggle audio. See the [feature brief](marble-civilization-feature-request.md).

Broadcast alternates the wide view with short close-ups of two marbles closing on each other. Use the Camera menu to stay with the pack. The indigo track takes its colors from the [Ukiyo-e palette](https://japanesecoloratlas.com/en/palettes/ukiyo-e-color-palette). Try [Broadcast on maple](https://stat.edushm.com/marble-civilization/?wood=evolving&palette=maple) or [the previous pack camera on maple](https://stat.edushm.com/marble-civilization/?wood=evolving&camera=pack&palette=maple).

[Try the paddle wheel and splitter from heat one](https://stat.edushm.com/marble-civilization/?wood=evolving&seed=17) without replacing your saved course. The first heat has a paddle wheel, then a guided island opens in heat two. Leave the HUD on for race timing and points. The finish camera stays with the line until the last crossing, then a wooden lift takes the eight marbles back to the start. Audio has quiet gaps between brief rolling contacts, impacts and construction taps.

[Compare marble paths before and after M5.9](deployment/M5.9-20261227T043031Z/trajectories.svg). The wooden course now has staggered round bumpers, gently banked shoulders and a funnel that feeds a lower channel. The pickup bars hold the marbles underneath. With sound enabled, each cup makes a soft pop as it grips the glass. The camera checks the view of the finish for every layout.

From M5.10 onward the evolving viewer checks for deployments every 30 seconds. It switches between heats in the same browser tab. Refresh an older open viewer once to get this behavior. Append `&updates=0` to stay on the current build until manual reload.

M5.12 adds a splitter, two independent equal-length paths made of separate grid-aligned wooden blocks, and a merger. Both paths share the same drop and timing gates. Heavier, faster glass runs at around twice the previous physical pace. Old saved layouts finish their current championship without losing points; the new starter appears at the next championship. Open an isolated seed to see the new route immediately once the release is published.

See [growth rules, saved games and results](evolving/README.md).

## M5 · Marble Harbor

[Watch the league](https://stat.edushm.com/marble-civilization/) to build a city on this device. [Open your harbor](https://stat.edushm.com/marble-civilization/?city) in the same browser to watch it grow, or [preview 100 simulated seasons](https://stat.edushm.com/marble-civilization/?city=study) without touching your save. Each racer builds a district. The champion lights the central tower and adds a colored beacon after every season. See [city rules and recovery](m5/README.md).

## M4.6 · Meditative stream

The wooden feeds shift gently from warm to cool daylight. With sound enabled, rolling follows the marbles across the stereo field under a soft air sound. Wonderland shuffles each color’s 16 routes before repeating. The browser has the full stereo mix. The optional offline wood recorder uses a simplified mono mix.

## M4.5 · Materials and light

All wooden views share new maple grain, softer shadows, window light and refractive glass. The stationary camera lets the viewer compute contact shading once per set. Use `?wood=wonder&manual&seed=17` and `trialDemo.draw(6)` for a repeatable comparison.

## M4.4 · Wooden Wonderland

[Follow a marble around the mill](https://stat.edushm.com/marble-civilization/?wood=wonder) or use [the clean view](https://stat.edushm.com/marble-civilization/?wood=wonder&hud=0). Tap to toggle sound. Four switches, covered bridges and spiral bowls make sixteen paths. A sloping paddle lift brings each marble back into view at the top. One lap lasts 160 seconds including the 32-second return. The timed grooves and paddles keep the marbles apart. Use `node m4/wood-record.mjs --wonder` after packaging to record a full circuit.

## M4.3 · The Long Way

[Open the three-level wooden run](https://stat.edushm.com/marble-civilization/?wood=maze) or [open the clean stream view](https://stat.edushm.com/marble-civilization/?wood=maze&hud=0). Three switches lead to eight possible journeys, each just over a minute. The fixed camera keeps the bowls, switchbacks and return channels in view. See [timing and playback notes](m4/M4.3.md).

### Run locally

Use Node.js 24. Run `npm ci` and `npm start`, then open [the maze](http://127.0.0.1:5179/m4/?wood=maze) or [the league](http://127.0.0.1:5179/m4/). Run `npm test` for the automated tests.

Recordings and generated viewer files under `captures/` stay local. To generate the 85-second portrait recording, run `node m4/package.mjs` followed by `node m4/wood-record.mjs --maze` with Chrome, FFmpeg and FFprobe installed.

## M4.2 · Woodland

[Open the wooden stream](https://stat.edushm.com/marble-civilization/?wood) or [start on Maple Springs](https://stat.edushm.com/marble-civilization/?wood=maple). Tap **Enable sound** once for soft rolling and impact sounds. Tap the picture or press **M** to mute. The controls fade while sound is enabled. The [main league](https://stat.edushm.com/marble-civilization/) keeps its own tracks, standings and replays. See [stream notes](m4/M4.2.md).

## M4.1 · Marble physics and sound

[Watch the live race](https://stat.edushm.com/marble-civilization/) or [preview Crystal Palace](https://stat.edushm.com/marble-civilization/?course=crystal). Tap **Enable sound** once, then tap the race to mute or unmute. The three courses use Rapier at 120 Hz. [Release notes and measurements](m4/M4.1.md) cover passing room, race timing, saved results and the browser audio check.

## M4 · Three-course tour

[Watch the tour](https://stat.edushm.com/marble-civilization/) or [open the current tour locally](http://127.0.0.1:5179/m4/) after running `npm ci` and `npm start` on Node 24. Each season visits Crystal Palace, The Observatory and The Foundry four times apiece. See [course previews, timing results and limitations](m4/README.md).

## M3 · Directed race broadcast

[Watch the league](https://stat.edushm.com/marble-civilization/) or [start with a close finish](https://stat.edushm.com/marble-civilization/?demo). Tap for sound. See [M3 notes and recordings](m3/README.md) for the slow-motion replay, local highlights, muted viewer test and release evidence. With Node 24, run `npm ci` and `npm start` and open [M3 locally](http://127.0.0.1:5179/m3/).

## M2 · Full 3D league

[Open the earlier M2 viewer locally](http://127.0.0.1:5179/m2/) after running `npm ci` and `npm start` on Node 24. The 9:16 viewer starts on its own. Tap the race to enable impact sounds. The [M2 notes](m2/README.md) cover the moving workshop, scoring, starting-slot bias, recordings and test evidence. Use [the release workflow](deployment/README.md) to package a milestone.

## M1 motion trial

Open the [original trial](http://127.0.0.1:5179/m1/) or [read the motion trial notes](m1/README.md). This is a separate 16-second demonstration with a moving gate, banked bend and drop. The instructions below are for the original M0 league.

## Watch M0 locally

Use Node 24, npm and a WebGL 2 browser. Install once with `npm ci` and run `npm start`. Open [the spectator view](http://127.0.0.1:5179/) or [the portrait feed](http://127.0.0.1:5179/?broadcast=1). The feed fills a 9:16 viewport. Use one active instance per browser profile. Each tab runs its own simulation, and tabs on the same origin share a save.

| Key | Control |
| --- | --- |
| Space | Pause or resume |
| M | Enable or mute mechanical impacts |
| S | Cycle through 1×, 1.5×, 2× and 0.5× |
| B | Toggle portrait feed |
| Escape | Restore desktop panels when space permits |

For a local recording, set a browser source to 1080 × 1920 and open the portrait URL. Focus the source and press M for sound. Check levels before streaming. Keep the source active because browsers can throttle hidden views. Nothing automatically connects to YouTube.

## M0 race rules

Each heat randomizes starting positions, wheel phases and the lower wheel's direction. The solver runs 120 steps per simulated second. A marble scores when its center crosses the checkered line. The clock then holds the winning time. The eight lamps light in finishing order. Finishing times use interpolation within a step. The decimals reflect simulation timing.

A small impulse helps free a marble after 3.5 seconds without progress. A heat still stuck at 60 simulated seconds is redrawn without awarding points.

Positions earn 10, 8, 6, 5, 4, 3, 2 and 1 points. Ties favor more wins this season, faster lifetime best, then lower marble ID. The last heat crowns a champion. Another season starts automatically.

The browser saves completed heats, points, lifetime bests, the previous champion and ten recent results to local storage. Reloading during a race redraws that heat. When storage is blocked the league runs in memory.

## Verify and capture M0

- `npm test` runs the physics and scoring tests. `npm run build` makes a static copy under dist.
- With the development server running and Google Chrome installed, `node smoke.mjs` runs a headless browser check using a clean profile.
- `node capture.mjs 175` renders a seeded heat to captures/foundry.mp4. It needs Chrome and FFmpeg with the libx264 and AAC encoders. This offline capture uses fixed frame times and adds matching synthesized impacts. The seed selects a repeatable lane draw and obstacle setup. Omit it for the sample race.
- To use a different server port, adjust the URL in both browser scripts. The capture tool targets the development build.

## M0 limits

This is a stylized 3D presentation of a planar physics simulation. The material shaders approximate studio reflections. The exporter can render faster or slower than real time and its 30 fps output does not establish live capture performance.

The game runs in one browser tab. Unattended recovery, a persistent city and a live YouTube connection are future milestones.
