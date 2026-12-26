# Marble Civilization releases

Publish each milestone that passes its engineering checks to [stat.edushm.com/marble-civilization/](https://stat.edushm.com/marble-civilization/). The viewer study can run after deployment. Keep the original local game available. The deployment is separate from YouTube publishing.

## Build and verify the current tour

Use Node 24, Chrome with hardware AVC support, FFmpeg and FFprobe. Run `npm ci` and keep `npm start` running. Use a second terminal at the game root.

```sh
node m4/package.mjs
node m4/maze-check.mjs
npm test
node m3/verify.mjs --tour
node m4/storage.mjs
node m5/verify.mjs
node m4/wood-browser.mjs
node m4/wood-record.mjs --wonder
node m4/compare.mjs
node m3/record.mjs --tour
node m3/validate.mjs --tour
```

The three league simulations reuse M4.1 reports and the two garden courses reuse M4.2 reports while their physics source hashes match. Review [the city checks](../m5/README.md) and [course results](../m4/M4.3.md). After engineering checks pass, use a fresh UTC release ID. The previous static game directory remains available for rollback.

```sh
version=$(node -p 'require("./m4/version.mjs").milestone')
id="$version-$(date -u +%Y%m%dT%H%M%SZ)"
node m4/release.mjs "$id"
bash m1/publish.sh "$id"
node m1/check-release.mjs "$id"
node m3/verify.mjs --tour https://stat.edushm.com/marble-civilization/
node m4/storage.mjs https://stat.edushm.com/marble-civilization/
node m4/wood-browser.mjs https://stat.edushm.com/marble-civilization/
node m5/verify.mjs https://stat.edushm.com/marble-civilization/
```

## Build and verify M3

Run `npm ci` on Node 24 and leave `npm start` running. In another terminal, use the following commands with hardware-accelerated Google Chrome, FFmpeg and FFprobe.

```sh
node m3/package.mjs
npm test
node m3/verify.mjs
node m3/archive.mjs
node m3/record.mjs
node m3/validate.mjs
node m3/record.mjs --replays
```

The replay set lives in `m3/results/cases.json`. Run `node m3/scout.mjs` only to generate a new set of 20 qualifying first heats. Review the recording, results and clips as described in the [M3 report](../m3/README.md). Preserve the M2 sweep while the physics are unchanged. Assemble and publish the five files after engineering checks pass.

```sh
id="M3-$(date -u +%Y%m%dT%H%M%SZ)"
node m3/release.mjs "$id"
bash m1/publish.sh "$id"
node m1/check-release.mjs "$id"
node m3/verify.mjs https://stat.edushm.com/marble-civilization/
node m3/archive.mjs https://stat.edushm.com/marble-civilization/
```

## Build and verify M2

Use Node 24, Google Chrome with hardware AVC support, FFmpeg and FFprobe. Run `npm ci` and start the development server with `npm start`. In another terminal at the game root, run the following steps.

```sh
node m2/package.mjs
node m2/sweep.mjs 2000
npm test
node m2/verify-viewer.mjs
node m2/record.mjs
node m2/validate.mjs
node m2/probe.mjs season 12
```

Review the [M2 report](../m2/README.md) and recording. The package contains the static viewer and tracking test. The recording uses a fixed frame schedule. The release step verifies the sweep source hash and recorded portable viewer hash. It also checks completion, timing, scoring and decoded frames.

```sh
id="M2-$(date -u +%Y%m%dT%H%M%SZ)"
node m2/release.mjs "$id"
bash m1/publish.sh "$id"
node m1/check-release.mjs "$id"
node m2/verify-viewer.mjs https://stat.edushm.com/marble-civilization/
```

The deployment and checksum scripts in m1 are shared. Keep the previous release for rollback.

## Build and verify M1

From the game root, run the following with Node 24, Chrome, FFmpeg and FFprobe installed. Run the 10-minute test on a hardware-accelerated Mac with Chrome's Metal backend and hardware H.264 support.

```sh
npm ci
npm test
node m1/package.mjs
npm start
```

With the local server running, use another terminal at the project root.

```sh
node m1/verify-viewer.mjs
node m1/snapshot.mjs
node m1/measure.mjs 600 lite race
node m1/measure.mjs 16 lite macro
node m1/measure.mjs 16 rich macro
node m1/compare.mjs
```

Review the clips, timing reports and phone-size frames. A valid ten-minute capture requires fewer than 180 missed or lost frames out of 18,000, including encoder losses. Check that the decoded count matches the reported output. The comparison requires two complete 480-frame runs.

## M1 release and shared deployment details

After the checks pass, choose a new milestone-prefixed UTC release ID. This example uses M1.

```sh
id="M1-$(date -u +%Y%m%dT%H%M%SZ)"
node m1/release.mjs "$id"
bash m1/publish.sh "$id"
node m1/check-release.mjs "$id"
node m1/verify-viewer.mjs https://stat.edushm.com/marble-civilization/
```

Only the viewer HTML, referenced application bundle, font stylesheet, license notices and follow test are packaged. No private recordings, configuration or source diffs go to the host. Only change the asset allowlist if a later milestone needs more public files. Keep the target specific to this game.

Set `MC_DEPLOY_HOST` or run `git config --local marble.deployHost user@host` on the publishing machine. The remote path is `/opt/stat/marble-civilization`. Release archives, receipts and manifests live under `~/.local/share/marble-civilization/releases/<id>`. The deploy script checks the existing public directory against the saved releases before an atomic exchange. It stops on unknown contents. The previous site is preserved outside the document root. The first install uses a no-replace rename and has no predecessor.

For rollback, verify the current public tree against the active receipt and the retained previous site against the previous release manifest. Stage a fresh copy of that previous site on the same filesystem and exchange the two directories using Linux renameat2 with RENAME_EXCHANGE. Retain the displaced files and verify the restored HTTPS assets against the previous manifest. For the first installation, withdrawing the release means moving only this verified game directory back to its private release directory. Do not change the web server or neighboring games.
