# Rubik's Cube solver (rubiks-cube-solver-01-run-20261129)

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129), [![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/djesaoma/rubiks-cube-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129), [![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/djesaoma/rubiks-cube-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

[Bounty page](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

`node main.ts` reads every `/input/<id>/cube.txt` and writes `/output/<id>/solution.txt`.

- Kociemba's two-phase algorithm, searched over six views of each cube (three axes x cube/inverse) by increasing
  phase-1 depth, keeping the shortest solution found.
- Phase 1 prunes on max(slice x twist, slice x flip, twist x flip); phase 2 on max(corner perm x slice perm,
  edge perm x slice perm). All tables (about 8 MB) are built at start-up in about 2 s; nothing is shipped.
- The search is capped by nodes visited (a 30M-node pool shared across the set; cubes that finish early hand their
  leftovers to later cubes), never by the clock, so repeated runs are byte-identical.
- Every answer is replayed on the cube before it is written.

`core.mjs` holds the cube model and tables. An optional first argument to main.ts overrides the node pool for local tuning only.
