# Feature: evolving 3D modular wooden marble-run track

Repository: https://github.com/sh4d0w28/ai-marble-civilization

Create issue: https://github.com/sh4d0w28/ai-marble-civilization/issues/new

## Concept

Add a standalone autonomous race mode: a growing wooden marble-run construction inspired by modular wooden marble-run toys (e.g. [CUBORO](https://cuboro.com/en/)). The track itself grows after each completed race, rather than only the city around it. Preserve the existing league and wooden stream modes.

## Quantized 3D construction, not a single vertical tower

Use a fixed-size cubic grid with a configurable global unit length L (e.g. 10 or 20 world units). Every module occupies whole cells: integer dimensions (w,d,h), integer grid origin (x,y,z), and grid-aligned right-angle rotations. World-space footprints are exactly (wL,dL,hL); no arbitrary fractional dimensions or positions. Connectors must align on shared cell faces and standardized within-face ports. Curved internal grooves and funnels are free to have smooth geometry inside the occupied cells; their exterior footprints are still quantized.

Start with a handcrafted compact but genuinely three-dimensional route, with horizontal depth and multiple levels, rather than a narrow one-column tower. The initial envelope and number of pieces are flexible; a suggested envelope for the prototype is roughly 6×6×4 grid cells, with gaps/negative space visible.

Example module families (width × depth × height in grid cells):
- 1×1×1: straight channel, narrow passage, corner or hole/drop.
- 1×2×1 or 1×3×1: long narrow groove; 2×1×1: wider or crosswise short channel.
- 2×2×1: wide wooden groove, branch/merge, banked corner with passing room.
- 3×3×1: spiral funnel/bowl with one or more exits.
- 1×1×2 or 1×1×3: vertical connectors/drops spanning floors.
- Other integer-grid bridges, slopes, parallel grooves, enclosed tunnels and support blocks.

Geometry and collision surfaces come from the same module definitions. Wide sections allow several marbles side by side and overtaking; narrow sections may create temporary bottlenecks but no unavoidable jams. Mix visible channels and tunnels where marbles briefly disappear and re-emerge at another level. Use the existing natural wooden materials and glass marbles with actual rigid-body races, not predetermined positions.

## Autonomous growth

1. Release eight distinguishable marbles into the initial valid course and run a full race to the finish.
2. After each successfully completed race, add one or two functional modules to the shared 3D construction. Growth may extend width/depth, add a higher/lower tier, insert an extra channel or add a branching route that reconnects to the finish. No changes during a race.
3. Validate candidate placement before committing: compatible occupied cells and ports, no incompatible overlap, gravity/clearance, and a traversable route from start to finish for all branches. Reject invalid candidates and try another; if no valid expansion exists, replay the last valid layout and log why.
4. Show the assembly step and new connections briefly, then reset and release the next race automatically. Persist layout, seed, revision and race count across reloads. Retain equal marble properties, fair starting positions and existing scoring.
5. Growth must change the racing experience, not just add decoration or extend one line upward. Adapt the camera as the structure grows, keep marbles readable in portrait 9:16, and establish practical performance/route-length limits for long unattended operation.

## First playable slice

- A handcrafted 3D assembly with at least two levels, one wide passing section, one meaningful branch/merge and one vertical drop or tunnel.
- Data-driven integer-grid module catalogue with dimensions, compatible ports, rotations and matching visual/collision geometry.
- Several consecutive completed races automatically add one or two modules between races; layout resumes after reload without affecting other modes or city saves.
- Validate deterministic growth, route connectivity, race completion and jam recovery over seeded runs.
- Capture a short portrait preview showing before/after growth and at least one real overtake or alternative path. Measure frame time and completion/jam rate on the intended device.

Out of scope for the first slice: full manual construction editor, network multiplayer, paid unlocks or YouTube integration. Choose a milestone number after reviewing the existing M6/M7 roadmap.
