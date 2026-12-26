# The Foundry · M1 motion trial

With the development server running, watch the [race](http://127.0.0.1:5179/m1/), [macro cuts](http://127.0.0.1:5179/m1/?shot=macro) or [overhead camera](http://127.0.0.1:5179/m1/?shot=overhead). Tap the scene or press **M** to toggle mechanical sounds. **Space** pauses and resumes. Use `?hud=0` for a clean picture or `?quality=rich` for extra reflections.

The browser draws the entire frame, including the race graphics. The [portable HTML](../captures/Foundry.html) contains the fonts, Three.js scene and Rapier WebAssembly. It runs offline in a WebGL 2 browser. The [original still study](../captures/Foundry-study.html) and the separate [M0 league](http://127.0.0.1:5179/) remain available locally.

## What the trial demonstrates

- A real 3D simulation at 120 fixed steps per simulated second. Eight rolling spheres reach a retractable gate, bank through a bend and drop 0.61 world units onto a lower section. The landing zone has a raised guard.
- Each demonstration lasts 16 wall-clock seconds at 0.8× speed. The timing display uses simulated time after release and stops at the first center crossing. The race camera uses a starting-grid view, a wide shot and a closer finish view.
- The physical setup repeats for a controlled comparison. Later heats shuffle the identities in the same eight slots. The heat counter cycles every twelve runs. No points are awarded and no M0 saves are changed.
- The studio uses a cached background with depth, contact patches, projected light and a glass shader. Standard mode uses studio reflections. Rich mode adds analytic reflections of nearby spheres, multisampling when supported and more focus samples. The comparison measures these two presets as a whole.
- Small browser screens use a 540–720 pixel wide internal render, depending on pixel ratio. The 1080 × 1920 recording target applies to a full-size capture viewport. A phone-sized desktop browser does not establish physical Huawei performance.

## Five-viewer test

Open [Follow the marble](http://127.0.0.1:5179/m1/follow.html) on one phone. Each of five different first-time viewers gets one attempt. The test circles a randomly selected racer, hides the marker on start and freezes the picture in grayscale after the bend. The viewer taps the marble they followed. The target is four correct choices out of five.

The test stores only a short list of pass/fail values in local storage on that browser. There is no collection endpoint. Keep the same page open and pass the phone to the next viewer. Read the group score at the end. Separate phones keep separate scores. Automated UI checks use throwaway profiles and provide no human results.

## Engineering evidence

See the [release workflow](../deployment/README.md) to reproduce the tests. The 10-minute run uses a 30 Hz wall-clock scheduler and the same viewer draw function. Chrome WebCodecs sends frames directly from the composited canvas to the hardware AVC encoder. The report counts missed scheduling slots, submitted frames, unique encoded timestamps and independently decoded frames. Startup warm-up runs before timing. The raw video-only stream is local. Clip audio is synthesized offline from the recorded physics contact times.

The next milestone builds a full mechanical course, varied physical starting conditions and league integration. The present trial does not demonstrate 24-hour recovery or live YouTube delivery.
