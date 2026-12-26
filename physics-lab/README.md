# Marble Civilization motion comparison

The table below describes the original experiment. The current preview uses the softer post response from [M4.1](../m4/M4.1.md) for the Rapier choices. The M4 baseline retains the old guided motion.

This local preview loops a single draw and has no access to saved standings. The first menu changes the track. The second changes the solver and marble diameter. The amber sound button or a tap on the race enables audio. Choose M4 baseline to compare M4 race motion, which uses Guided on the spirals and Rapier on The Foundry. The preview always uses the lab controls and output limiter.

## Crystal Palace

The initial sweep used heat seeds 1–24 per course. After choosing the bumper placement, I compared the following variants on heat seeds 25–120. Each row uses the same 96 draws. All 96 races in each group finished without a rescue.

| Model | Passes inside chutes | Races with a chute pass | Passes on whole track | Median longest near-contact |
|---|---:|---:|---:|---:|
| M4 at 100% | 2 | 2 | 384 | 7.82 s |
| Rapier at 72% | 0 | 0 | 454 | 0.07 s |
| Rapier at 72% with bumpers | 90 | 47 | 369 | 0.15 s |
| Rapier at 79% with bumpers | 89 | 40 | 353 | 0.19 s |

The spiral channels narrow from 1.88 to 1.72 world units. The current marble diameter is 0.912. Two need 1.824. Reducing the diameter to 0.66 gives the pair 0.40 units of extra room even at the narrowest point. With no bumper, the marbles still tend to run against the same outside rail. Each trial bumper moves across the outer edge of one spiral at station −7.

The counter checks active racers at 120 Hz. A pair must reverse a lead of more than 0.35 track stations in each direction. Opposite chutes are excluded until both racers merge. A chute pass must be confirmed before either racer reaches the merge. This metric can include a repass or a reversal at an obstacle. It can miss close passes. Near-contact measures the longest continuous period in a race that the same two active centers stay within 1.02 diameters. It measures proximity, including overlaps.

The primary comparison changes several things together, including gravity, launch velocity, contact response, and movement constraints. The launch drum and return still use animation. The two balls benchmark uses 12 frictionless impacts per engine with equal masses and a target separation speed of 78% of incoming speed. Rapier achieved 78% and cannon-es ranged from 68% to 91% in this configuration. This does not measure full-track cannon-es performance.

## Reproduce

Run from the project root. The standalone file is captures/Marble-physics.html. The compiled browser preview is in captures/physics-lab. Detailed rows and browser logs are in captures/physics-check.

```sh
mkdir -p captures/physics-check
node physics-lab/package.mjs
node_modules/.bin/vite preview --host 127.0.0.1 --port 5183 --strictPort --outDir captures/physics-lab
```

In a second terminal run the comparisons. The optional engine check takes a path to an independently installed copy of cannon-es 0.20.0.

```sh
FIRST_SEED=25 CRYSTAL=1 node physics-lab/measure.mjs 96
FIRST_SEED=25 CRYSTAL=1 node physics-lab/measure.mjs 96 --trial .33
FIRST_SEED=25 REPORT=m4/results/4.1/passing.json node physics-lab/measure.mjs 96 --trial .33 -7 -.39
FIRST_SEED=25 REPORT=captures/physics-check/tuned-36.json node physics-lab/measure.mjs 96 --trial .36 -7 -.39
node physics-lab/engines.mjs /path/to/node_modules/cannon-es
```
