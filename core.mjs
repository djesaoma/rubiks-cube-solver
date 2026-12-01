// The cube model and every move and pruning table of the two-phase search, built at start-up from the six face turns
// (the cubie model of the kit's cube.mjs: corners URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB and edges UR, UF, UL, UB, DR,
// DF, DL, DB, FR, FL, BL, BR). Pure: it reads nothing.

export const FACES = 'URFDLB';
const BASIC = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];
const URF3 = { cp: [0, 4, 5, 1, 3, 7, 6, 2], co: [1, 2, 1, 2, 2, 1, 2, 1], ep: [1, 8, 5, 9, 3, 11, 7, 10, 0, 4, 6, 2], eo: [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1] };

const fi = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [fi('U', 9), fi('R', 1), fi('F', 3)], [fi('U', 7), fi('F', 1), fi('L', 3)],
  [fi('U', 1), fi('L', 1), fi('B', 3)], [fi('U', 3), fi('B', 1), fi('R', 3)],
  [fi('D', 3), fi('F', 9), fi('R', 7)], [fi('D', 1), fi('L', 9), fi('F', 7)],
  [fi('D', 7), fi('B', 9), fi('L', 7)], [fi('D', 9), fi('R', 9), fi('B', 7)],
];
const EDGE_FACELET = [
  [fi('U', 6), fi('R', 2)], [fi('U', 8), fi('F', 2)], [fi('U', 4), fi('L', 2)], [fi('U', 2), fi('B', 2)],
  [fi('D', 6), fi('R', 8)], [fi('D', 2), fi('F', 8)], [fi('D', 4), fi('L', 8)], [fi('D', 8), fi('B', 8)],
  [fi('F', 6), fi('R', 4)], [fi('F', 4), fi('L', 6)], [fi('B', 6), fi('L', 4)], [fi('B', 4), fi('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

export function identity() {
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
}

export function multiply(a, b) {
  const out = identity();
  for (let to = 0; to < 8; to++) {
    out.cp[to] = a.cp[b.cp[to]];
    out.co[to] = (a.co[b.cp[to]] + b.co[to]) % 3;
  }
  for (let to = 0; to < 12; to++) {
    out.ep[to] = a.ep[b.ep[to]];
    out.eo[to] = (a.eo[b.ep[to]] + b.eo[to]) % 2;
  }
  return out;
}

export function inverse(a) {
  const out = identity();
  for (let i = 0; i < 8; i++) {
    out.cp[a.cp[i]] = i;
    out.co[a.cp[i]] = (3 - a.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    out.ep[a.ep[i]] = i;
    out.eo[a.ep[i]] = a.eo[i];
  }
  return out;
}

export function sameCube(a, b) {
  for (let i = 0; i < 8; i++) if (a.cp[i] !== b.cp[i] || a.co[i] !== b.co[i]) return false;
  for (let i = 0; i < 12; i++) if (a.ep[i] !== b.ep[i] || a.eo[i] !== b.eo[i]) return false;
  return true;
}

export const MOVE_CUBE = [];
for (let face = 0; face < 6; face++) {
  let cube = identity();
  for (let power = 0; power < 3; power++) {
    cube = multiply(cube, BASIC[face]);
    MOVE_CUBE.push(cube);
  }
}
export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
export const inverseMove = (m) => 3 * ((m / 3) | 0) + 2 - (m % 3);

export function fromFacelets(text) {
  if (!/^[URFDLB]{54}$/.test(text)) return null;
  const cube = identity();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && text[CORNER_FACELET[i][ori]] !== 'U' && text[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const c1 = text[CORNER_FACELET[i][(ori + 1) % 3]];
    const c2 = text[CORNER_FACELET[i][(ori + 2) % 3]];
    const j = CORNER_COLOR.findIndex((name) => name[1] === c1 && name[2] === c2);
    if (j < 0) return null;
    cube.cp[i] = j;
    cube.co[i] = ori;
  }
  for (let i = 0; i < 12; i++) {
    const a = text[EDGE_FACELET[i][0]];
    const b = text[EDGE_FACELET[i][1]];
    let found = false;
    for (let j = 0; j < 12 && !found; j++) {
      if (EDGE_COLOR[j][0] === a && EDGE_COLOR[j][1] === b) { cube.ep[i] = j; cube.eo[i] = 0; found = true; }
      else if (EDGE_COLOR[j][0] === b && EDGE_COLOR[j][1] === a) { cube.ep[i] = j; cube.eo[i] = 1; found = true; }
    }
    if (!found) return null;
  }
  return cube;
}

export function permRank(arr, start, n) {
  let rank = 0;
  for (let i = 0; i < n; i++) {
    let smaller = 0;
    for (let j = i + 1; j < n; j++) if (arr[start + j] < arr[start + i]) smaller++;
    rank = rank * (n - i) + smaller;
  }
  return rank;
}

function permUnrank(rank, n) {
  const digits = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    digits[i] = rank % (n - i);
    rank = Math.floor(rank / (n - i));
  }
  const pool = [];
  for (let i = 0; i < n; i++) pool.push(i);
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = pool.splice(digits[i], 1)[0];
  return out;
}

const CHOOSE = [];
for (let n = 0; n <= 12; n++) {
  CHOOSE.push([]);
  for (let k = 0; k <= 4; k++) CHOOSE[n].push(k === 0 ? 1 : n < k ? 0 : CHOOSE[n - 1][k - 1] + (k <= n - 1 ? CHOOSE[n - 1][k] : 0));
}

export const getTwist = (c) => { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + c.co[i]; return t; };
function setTwist(c, t) {
  let sum = 0;
  for (let i = 6; i >= 0; i--) { c.co[i] = t % 3; sum += c.co[i]; t = (t / 3) | 0; }
  c.co[7] = (3 - (sum % 3)) % 3;
}
export const getFlip = (c) => { let f = 0; for (let i = 0; i < 11; i++) f = f * 2 + c.eo[i]; return f; };
function setFlip(c, f) {
  let sum = 0;
  for (let i = 10; i >= 0; i--) { c.eo[i] = f & 1; sum += c.eo[i]; f >>= 1; }
  c.eo[11] = sum & 1;
}

export function getSlice(c) {
  let idx = 0;
  let k = 0;
  for (let p = 0; p < 12; p++) if (c.ep[p] >= 8) { k++; idx += CHOOSE[p][k]; }
  return idx;
}
function getSliceSorted(c) {
  const order = [];
  for (let p = 0; p < 12; p++) if (c.ep[p] >= 8) order.push(c.ep[p] - 8);
  return getSlice(c) * 24 + permRank(order, 0, 4);
}
function setSliceSorted(c, ss) {
  let idx = (ss / 24) | 0;
  const order = permUnrank(ss % 24, 4);
  const positions = [];
  for (let k = 4; k >= 1; k--) {
    let p = 11;
    while (CHOOSE[p][k] > idx) p--;
    idx -= CHOOSE[p][k];
    positions.unshift(p);
  }
  let other = 0;
  let next = 0;
  for (let p = 0; p < 12; p++) {
    if (next < 4 && positions[next] === p) { c.ep[p] = order[next] + 8; next++; }
    else c.ep[p] = other++;
  }
}

export const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_PERM8 = 40320, N_M = 24;
const N_SS = 11880;
const SOLVED_SLICE = 494;
export const P2_MOVES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];
export const IS_P2 = new Uint8Array(18);
for (const m of P2_MOVES) IS_P2[m] = 1;

function buildMoveTable(n, set, get, moves) {
  const table = new Uint16Array(n * 18);
  for (let x = 0; x < n; x++) {
    const c = identity();
    set(c, x);
    for (const m of moves) table[x * 18 + m] = get(multiply(c, MOVE_CUBE[m]));
  }
  return table;
}

const ALL_MOVES = Array.from({ length: 18 }, (_, i) => i);
export const twistMove = buildMoveTable(N_TWIST, setTwist, getTwist, ALL_MOVES);
export const flipMove = buildMoveTable(N_FLIP, setFlip, getFlip, ALL_MOVES);
const ssMove = buildMoveTable(N_SS, setSliceSorted, getSliceSorted, ALL_MOVES);
export const cpMove = buildMoveTable(N_PERM8, (c, x) => { c.cp = permUnrank(x, 8); }, (c) => permRank(c.cp, 0, 8), ALL_MOVES);
export const epMove = buildMoveTable(
  N_PERM8,
  (c, x) => { const p = permUnrank(x, 8); for (let i = 0; i < 8; i++) c.ep[i] = p[i]; },
  (c) => permRank(c.ep, 0, 8),
  P2_MOVES,
);
export const sliceMove = new Uint16Array(N_SLICE * 18);
for (let s = 0; s < N_SLICE; s++) for (let m = 0; m < 18; m++) sliceMove[s * 18 + m] = (ssMove[s * 24 * 18 + m] / 24) | 0;
export const mMove = new Uint16Array(N_M * 18);
for (let x = 0; x < N_M; x++) for (const m of P2_MOVES) mMove[x * 18 + m] = ssMove[(SOLVED_SLICE * 24 + x) * 18 + m] % 24;

function buildPrune(nA, nB, moveA, moveB, moves, start) {
  const size = nA * nB;
  const table = new Uint8Array(size).fill(255);
  table[start] = 0;
  let filled = 1;
  for (let depth = 0; filled < size; depth++) {
    let added = 0;
    for (let i = 0; i < size; i++) {
      if (table[i] !== depth) continue;
      const a = (i / nB) | 0;
      const b = i - a * nB;
      for (const m of moves) {
        const j = moveA[a * 18 + m] * nB + moveB[b * 18 + m];
        if (table[j] === 255) { table[j] = depth + 1; added++; }
      }
    }
    if (added === 0) break;
    filled += added;
  }
  return table;
}

export const pruneSliceTwist = buildPrune(N_SLICE, N_TWIST, sliceMove, twistMove, ALL_MOVES, SOLVED_SLICE * N_TWIST);
export const pruneSliceFlip = buildPrune(N_SLICE, N_FLIP, sliceMove, flipMove, ALL_MOVES, SOLVED_SLICE * N_FLIP);
export const pruneTwistFlip = buildPrune(N_TWIST, N_FLIP, twistMove, flipMove, ALL_MOVES, 0);
export const pruneCornerM = buildPrune(N_PERM8, N_M, cpMove, mMove, P2_MOVES, 0);
export const pruneEdgeM = buildPrune(N_PERM8, N_M, epMove, mMove, P2_MOVES, 0);

const URF3_INV = multiply(URF3, URF3);
export const conjugate = (c) => multiply(multiply(URF3_INV, c), URF3);
const CONJ_MOVE = new Array(18);
for (let m = 0; m < 18; m++) {
  const image = conjugate(MOVE_CUBE[m]);
  CONJ_MOVE[m] = MOVE_CUBE.findIndex((x) => sameCube(x, image));
}
if (CONJ_MOVE.some((m) => m < 0)) throw new Error('the URF3 symmetry does not map moves to moves');
export const UNCONJ_MOVE = new Array(18);
for (let m = 0; m < 18; m++) UNCONJ_MOVE[CONJ_MOVE[m]] = m;

export const EP_OF_MOVE = new Int8Array(18 * 12);
export const CP_OF_MOVE = new Int8Array(18 * 8);
for (let m = 0; m < 18; m++) {
  for (let i = 0; i < 12; i++) EP_OF_MOVE[m * 12 + i] = MOVE_CUBE[m].ep[i];
  for (let i = 0; i < 8; i++) CP_OF_MOVE[m * 8 + i] = MOVE_CUBE[m].cp[i];
}
