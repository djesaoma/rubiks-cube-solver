// A two-phase Rubik's Cube solver (Kociemba's algorithm): six views of each cube (three axes, the cube and its
// inverse) searched together by total length, phase-1 pruning on slice x twist, slice x flip and twist x flip, phase-2
// pruning on corner perm x slice perm and edge perm x slice perm (core.mjs builds every table at start-up). The search
// is budgeted by nodes visited from one pool shared by the set's cubes, never by the clock, so two runs answer byte
// for byte the same.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CP_OF_MOVE, EP_OF_MOVE, IS_P2, MOVE_CUBE, N_FLIP, N_M, N_TWIST, P2_MOVES, UNCONJ_MOVE, conjugate, cpMove, epMove,
  flipMove, fromFacelets, getFlip, getSlice, getTwist, identity, inverse, inverseMove, mMove, moveName, multiply,
  permRank, pruneCornerM, pruneEdgeM, pruneSliceFlip, pruneSliceTwist, pruneTwistFlip, sameCube, sliceMove, twistMove,
} from './core.mjs';

const INPUT = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODE_POOL = process.argv[2] ? Number(process.argv[2]) : 30000000;
const GOOD_ENOUGH = 14;

let nodes = 0;
let budget = 0;
let aborted = false;
let best = 99;
let bestMoves = null;
let view = null;
const path1 = new Int8Array(32);
const path2 = new Int8Array(32);
const epA = new Int8Array(12);
const epB = new Int8Array(12);
const cpA = new Int8Array(8);
const cpB = new Int8Array(8);

function phase2(cp, ep, mp, rem, lastFace, depth) {
  if (rem === 0) return cp === 0 && ep === 0 && mp === 0;
  if (++nodes > budget && bestMoves !== null) { aborted = true; return false; }
  for (let k = 0; k < 10; k++) {
    const m = P2_MOVES[k];
    const face = (m / 3) | 0;
    if (face === lastFace || lastFace === face + 3) continue;
    const nmp = mMove[mp * 18 + m];
    const ncp = cpMove[cp * 18 + m];
    if (pruneCornerM[ncp * N_M + nmp] >= rem) continue;
    const nep = epMove[ep * 18 + m];
    if (pruneEdgeM[nep * N_M + nmp] >= rem) continue;
    path2[depth] = m;
    if (phase2(ncp, nep, nmp, rem - 1, face, depth + 1)) return true;
    if (aborted) return false;
  }
  return false;
}

function leaf(d1) {
  if (d1 > 0 && IS_P2[path1[d1 - 1]]) return;
  const limit = best - 1 - d1;
  if (limit < 0) return;
  let esrc = epA, edst = epB, csrc = cpA, cdst = cpB;
  for (let i = 0; i < 12; i++) esrc[i] = view.cube.ep[i];
  for (let i = 0; i < 8; i++) csrc[i] = view.cube.cp[i];
  for (let i = 0; i < d1; i++) {
    const m = path1[i];
    for (let to = 0; to < 12; to++) edst[to] = esrc[EP_OF_MOVE[m * 12 + to]];
    for (let to = 0; to < 8; to++) cdst[to] = csrc[CP_OF_MOVE[m * 8 + to]];
    let t = esrc; esrc = edst; edst = t;
    t = csrc; csrc = cdst; cdst = t;
  }
  const cp = permRank(csrc, 0, 8);
  const epc = permRank(esrc, 0, 8);
  const mpc = permRank(esrc, 8, 4);
  const ha = pruneCornerM[cp * N_M + mpc];
  const hb = pruneEdgeM[epc * N_M + mpc];
  const h = ha > hb ? ha : hb;
  if (h > limit) return;
  const lastFace = d1 > 0 ? (path1[d1 - 1] / 3) | 0 : -1;
  for (let len = h; len <= limit; len++) {
    if (phase2(cp, epc, mpc, len, lastFace, 0)) {
      best = d1 + len;
      bestMoves = view.translate([...path1.subarray(0, d1), ...path2.subarray(0, len)]);
      return;
    }
    if (aborted) return;
  }
}

function phase1(twist, flip, slice, rem, lastFace, depth) {
  if (rem === 0) { leaf(depth); return; }
  if (++nodes > budget && bestMoves !== null) { aborted = true; return; }
  for (let m = 0; m < 18; m++) {
    const face = (m / 3) | 0;
    if (face === lastFace || lastFace === face + 3) continue;
    const ns = sliceMove[slice * 18 + m];
    const nt = twistMove[twist * 18 + m];
    if (pruneSliceTwist[ns * N_TWIST + nt] >= rem) continue;
    const nf = flipMove[flip * 18 + m];
    if (pruneSliceFlip[ns * N_FLIP + nf] >= rem) continue;
    if (pruneTwistFlip[nt * N_FLIP + nf] >= rem) continue;
    path1[depth] = m;
    phase1(nt, nf, ns, rem - 1, face, depth + 1);
    if (aborted || best <= GOOD_ENOUGH) return;
    if (depth + rem >= best) return;
  }
}

function bound1(v) {
  const a = pruneSliceTwist[v.slice * N_TWIST + v.twist];
  const b = pruneSliceFlip[v.slice * N_FLIP + v.flip];
  const c = pruneTwistFlip[v.twist * N_FLIP + v.flip];
  return Math.max(a, b, c);
}

function makeViews(cube) {
  const views = [];
  for (const inv of [false, true]) {
    let c = inv ? inverse(cube) : cube;
    for (let k = 0; k < 3; k++) {
      const turns = k;
      const translate = (moves) => {
        let out = moves.slice();
        for (let t = 0; t < turns; t++) out = out.map((m) => UNCONJ_MOVE[m]);
        if (inv) out = out.reverse().map(inverseMove);
        return out;
      };
      views.push({ cube: c, translate, twist: getTwist(c), flip: getFlip(c), slice: getSlice(c) });
      c = conjugate(c);
    }
  }
  return views;
}

function solves(cube, moves) {
  let c = cube;
  for (const m of moves) c = multiply(c, MOVE_CUBE[m]);
  return sameCube(c, identity());
}

function solve(cube, allowance) {
  nodes = 0;
  budget = allowance;
  aborted = false;
  best = 99;
  bestMoves = null;
  if (sameCube(cube, identity())) return [];
  const views = makeViews(cube);
  for (let d1 = 0; d1 < best && !aborted && best > GOOD_ENOUGH; d1++) {
    for (const v of views) {
      if (bound1(v) > d1) continue;
      view = v;
      phase1(v.twist, v.flip, v.slice, d1, -1, 0);
      if (aborted || best <= GOOD_ENOUGH) break;
    }
  }
  if (bestMoves === null || !solves(cube, bestMoves)) throw new Error('no verified solution');
  return bestMoves;
}

const ids = readdirSync(INPUT).sort();
let pool = NODE_POOL;
ids.forEach((id, index) => {
  const cube = fromFacelets(readFileSync(join(INPUT, id, 'cube.txt'), 'utf8').trim());
  let text = '';
  if (cube !== null) {
    const allowance = Math.max(1, Math.floor(pool / (ids.length - index)));
    try { text = solve(cube, allowance).map(moveName).join(' '); } catch { text = ''; }
    pool -= Math.min(nodes, allowance);
  }
  mkdirSync(join(OUTPUT, id), { recursive: true });
  writeFileSync(join(OUTPUT, id, 'solution.txt'), text + '\n');
});
