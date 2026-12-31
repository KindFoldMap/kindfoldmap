// The way of a connecting line: like a road between houses, through the gaps between the boxes, never across a name, a sentence or a box that it doesn't belong to.
// In the box that holds both ends the way is looked for first, from the one inside it to the other. Where it leaves a box there is a gate, and what lies deeper inside comes to that gate.
// Everything that goes to one gate, or to one box, follows one tree of shortest ways. So ways that meet stay together: these are the streets that cables.js fills.
const OVER = 40;                                           // so many times longer may a detour be before a line crosses something after all
const MOST = 1.2e6, KEPT = 5e6;                            // crossings of streets in one search, and in all that are remembered

/** one box from the inside: its walls = what stands in it, [x, y, x2, y2]. Between two edges next to each other lies one street, in the middle: whoever goes the same way takes the same one */
class Room {
  constructor(rect, walls, gap, gate) {
    this.rect = rect; this.gap = gap; const inside = (v, a, b) => Math.max(a, Math.min(b, v));
    const lines = (lo, hi, i, pin) => {
      const E = new Set([lo, hi]); for (const w of walls) if (w[0] < rect[2] && w[2] > rect[0] && w[1] < rect[3] && w[3] > rect[1]) { E.add(inside(w[i], lo, hi)); E.add(inside(w[i + 2], lo, hi)); }
      const S = [...E].sort((a, b) => a - b), L = []; for (let k = 1; k < S.length; k++) if (S[k] - S[k - 1] > 1e-6) L.push((S[k] + S[k - 1]) / 2);
      if (pin !== undefined && !L.some(v => Math.abs(v - pin) < 1e-6)) L.push(pin); return Float64Array.from(L).sort();
    };
    const across = gate && gate[2] === 0;                    // through the left or the right edge, or through the lower one
    this.x = lines(rect[0], rect[2], 0, gate && !across ? gate[0] : undefined); this.y = lines(rect[1], rect[3], 1, across ? gate[1] : undefined);
    this.W = this.x.length; this.H = this.y.length; this.many = this.W * this.H; if (this.many > MOST) return;
    this.shut = new Uint8Array(this.many);
    for (const [a, b, c, d] of walls) { const i0 = above(this.x, a), i1 = above(this.x, c), j0 = above(this.y, b), j1 = above(this.y, d); for (let j = j0; j < j1; j++) this.shut.fill(1, j * this.W + i0, j * this.W + i1); }
  }
  /** the crossings right beside a box, each with the side it lies on (0 left or right, 1 above or below) and what it costs to get there. Through the middle of a side is best. named: the way goes on inside the box, and at its upper edge stands its name */
  beside([a, b, c, d], named) {
    const { x, y, W, H } = this, out = [], i0 = above(x, a), i1 = above(x, c), j0 = above(y, b), j1 = above(y, d), g = this.gap;
    for (let j = j0; j < j1; j++) { const far = Math.abs(y[j] - (b + d) / 2) / (d - b) * g; if (i0) out.push([j * W + i0 - 1, 0, a - x[i0 - 1] + far, a, y[j]]); if (i1 < W) out.push([j * W + i1, 0, x[i1] - c + far, c, y[j]]); }
    for (let i = i0; i < i1; i++) { const far = Math.abs(x[i] - (a + c) / 2) / (c - a) * g; if (j0 && !named) out.push([(j0 - 1) * W + i, 1, b - y[j0 - 1] + far, x[i], b]); if (j1 < H) out.push([j1 * W + i, 1, y[j1] - d + far, x[i], d]); }
    return out;
  }
}
/** the first of these that lies above v */
function above(L, v) { let a = 0, b = L.length; while (a < b) { const m = a + b >> 1; if (L[m] <= v) a = m + 1; else b = m; } return a; }

/** the shortest ways to one goal, a box in the room or a gate in its edge, from wherever one asks. It looks only as far as it has to, and goes on from there the next time */
class Tree {
  constructor(room, goal, gate, named) {
    this.room = room; const N = room.many; this.best = new Float64Array(N * 2).fill(Infinity); this.back = new Int32Array(N * 2).fill(-1); this.heap = []; this.ends = new Map(); this.turn = room.gap * 3;
    if (gate) { const [x, y, s] = gate, i = s ? above(room.x, x - 1e-6) : x > (room.rect[0] + room.rect[2]) / 2 ? room.W - 1 : 0, j = s ? room.H - 1 : above(room.y, y - 1e-6); this.begin(j * room.W + i, s, 0, x, y); }
    else for (const [n, s, c, x, y] of room.beside(goal, named)) this.begin(n, s, c, x, y);
  }
  begin(n, s, c, x, y) { const k = n * 2 + s; if (c < this.best[k]) { this.ends.set(k, [x, y]); this.push(k, c, -1); } }
  push(k, c, from) {
    if (c >= this.best[k] - 1e-9) return; this.best[k] = c; this.back[k] = from; const H = this.heap; let i = H.push([c, k]) - 1;
    while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; }
  }
  pop() {
    const H = this.heap, t = H[0], l = H.pop(); if (!H.length) return t; H[0] = l; let i = 0;
    for (; ;) { let c = 2 * i + 1; if (c >= H.length) return t; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[i][0]) return t;[H[c], H[i]] = [H[i], H[c]]; i = c; }
  }
  /** the corners from the edge of this box to the goal */
  from(box, named) {
    const { x, y, W, H, shut } = this.room, doors = this.room.beside(box, named), at = new Map(); let end = -1, last = Infinity, start = null;
    const look = (n, s, stub, X, Y) => { for (const t of [0, 1]) { const c = this.best[n * 2 + t] + stub + (t === s ? 0 : this.turn); if (c < last - 1e-9) { last = c; end = n * 2 + t; start = [X, Y]; } } };
    for (const d of doors) { look(...d); const L = at.get(d[0]); if (L) L.push(d); else at.set(d[0], [d]); }
    while (this.heap.length && this.heap[0][0] < last) {
      const [c, k] = this.pop(); if (c > this.best[k] + 1e-9) continue; const n = k >> 1, s = k & 1, i = n % W, j = (n - i) / W; for (const d of at.get(n) || []) look(...d);
      const go = (m, t, d) => this.push(m * 2 + t, c + d * (shut[n] || shut[m] ? OVER : 1) + (t === s ? 0 : this.turn), k);
      if (i + 1 < W) go(n + 1, 0, x[i + 1] - x[i]); if (i) go(n - 1, 0, x[i] - x[i - 1]); if (j + 1 < H) go(n + W, 1, y[j + 1] - y[j]); if (j) go(n - W, 1, y[j] - y[j - 1]);
    }
    if (end < 0) return null; const P = [start]; let k = end; for (; ; k = this.back[k]) { const n = k >> 1, i = n % W; P.push([x[i], y[(n - i) / W]]); if (this.back[k] < 0) break; } P.push(this.ends.get(k)); return corners(P);
  }
}

/** only the corners: what lies on a straight stretch is left out */
export function corners(P) {
  const O = []; for (const p of P) { const q = O[O.length - 1], r = O[O.length - 2]; if (q && Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6) continue; if (r && (Math.abs(r[0] - q[0]) < 1e-6 && Math.abs(q[0] - p[0]) < 1e-6 || Math.abs(r[1] - q[1]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6)) O.pop(); O.push(p); } return O;
}
const rect = n => [n.X, n.Y, n.X + n.bw, n.Y + n.bh];

/** remembers the streets of a map. Boxes are {X, Y, bw, bh, up, kids, deep, …} as draw.js lays them; walls(n) says what stands inside n, gap(n) how wide its gaps are, weight(n) how much hangs on it: the ways lead to the heavier one */
export class Streets {
  constructor(walls, gap, weight = () => 0) { this.walls = walls; this.gap = gap; this.weight = weight; this.trees = new Map(); this.size = 0; }
  /** the inside of n is another one now */
  forget(n) { for (const [k, t] of this.trees) { for (let u = t.of; u; u = u.up) if (u === n) { this.trees.delete(k); this.size -= t.room.many; break; } } }
  tree(room, goal, gate, named) {
    let L = this.names ??= new Map(), name = L.get(room); if (!name) L.set(room, name = L.size + 1); const key = `${name} ${gate ? gate.map(v => Math.round(v * 1e3)).join(' ') : rect(goal).join(' ') + (named ? ' in' : '')}`;
    let t = this.trees.get(key); if (t) { this.trees.delete(key); this.trees.set(key, t); return t; }                       // the one used last goes last
    const r = new Room(rect(room), this.walls(room), this.gap(room), gate); if (r.many > MOST) return null; t = new Tree(r, goal && rect(goal), gate, named); t.of = room; this.trees.set(key, t); this.size += r.many;
    for (const [k, o] of this.trees) { if (this.size <= KEPT || o === t) break; this.trees.delete(k); this.size -= o.room.many; } return t;
  }
  /** in a room with too many things for one search: only what lies around the two, wider and wider, and at last straight on */
  near(room, a, b, gate, an, bn) {
    const R = rect(room), W = this.walls(room), g = this.gap(room), to = b || [gate[0], gate[1], gate[0], gate[1]]; let best = null;
    for (const part of [.03, .12, .4]) {
      const mx = (R[2] - R[0]) * part + 3 * g, my = (R[3] - R[1]) * part + 3 * g, c = [Math.max(R[0], Math.min(a[0], to[0]) - mx), Math.max(R[1], Math.min(a[1], to[1]) - my), Math.min(R[2], Math.max(a[2], to[2]) + mx), Math.min(R[3], Math.max(a[3], to[3]) + my)];
      const L = W.filter(w => w[0] < c[2] && w[2] > c[0] && w[1] < c[3] && w[3] > c[1]), r = L.length < 900 && new Room(c, L, g, gate); if (!r || r.many > MOST / 4) break; best = new Tree(r, b, gate, bn).from(a, an) || best; if (best && !crossed(best, L)) break;
    }
    if (best) return best; const p = [a[2], (a[1] + a[3]) / 2], q = b ? [b[0], (b[1] + b[3]) / 2] : [gate[0], gate[1]], m = (p[0] + q[0]) / 2; return corners(gate?.[2] ? [p, [q[0], p[1]], q] : [p, [m, p[1]], [m, q[1]], q]);
  }
  /** is the way between two neighbours looked for from b to a? */
  turned(A, B) { const wa = this.weight(A), wb = this.weight(B); return wa > wb || wa === wb && (A.X - B.X || A.Y - B.Y) > 0; }
  /** from box a to box b, as corners on the poster; null when one holds the other. rooms: for each stretch, the boxes it runs in */
  way(a, b) {
    const U = [a], V = [b], top = L => L[L.length - 1]; while (top(U).deep > top(V).deep) U.push(top(U).up); while (top(V).deep > top(U).deep) V.push(top(V).up);
    while (top(U) !== top(V)) { U.push(top(U).up); V.push(top(V).up); } if (U.length < 2 || V.length < 2) return null;
    const room = top(U), A = U[U.length - 2], B = V[V.length - 2], turned = this.turned(A, B), [S, G, sn, gn] = turned ? [B, A, B !== b, A !== a] : [A, B, A !== a, B !== b];
    let P = this.tree(room, G, null, gn)?.from(rect(S), sn) || this.near(room, rect(S), rect(G), null, sn, gn); if (turned) P = [...P].reverse();
    const parts = [[room, P]], side = (n, [x, y]) => Math.abs(x - n.X) < 1e-6 || Math.abs(x - n.X - n.bw) < 1e-6 ? 0 : 1;
    const down = (L, p, add) => { for (let i = L.length - 2; i > 0; i--) { const gate = [...p, side(L[i], p)], Q = this.tree(L[i], null, gate)?.from(rect(L[i - 1]), i > 1) || this.near(L[i], rect(L[i - 1]), null, gate, i > 1); add(L[i], Q); p = Q[0]; } };
    down(U, P[0], (n, Q) => parts.unshift([n, Q])); down(V, P[P.length - 1], (n, Q) => parts.push([n, [...Q].reverse()]));
    const out = corners(parts.flatMap(x => x[1])); out.turned = turned; out.rooms = out.slice(1).map(() => []);
    for (const [n, Q] of parts) for (let i = 1; i < Q.length; i++) { const [x, y] = [(Q[i][0] + Q[i - 1][0]) / 2, (Q[i][1] + Q[i - 1][1]) / 2]; for (let k = 1; k < out.length; k++) { const p = out[k - 1], q = out[k]; if (x >= Math.min(p[0], q[0]) - 1e-6 && x <= Math.max(p[0], q[0]) + 1e-6 && y >= Math.min(p[1], q[1]) - 1e-6 && y <= Math.max(p[1], q[1]) + 1e-6 && Math.abs(Q[i][0] - Q[i - 1][0]) < 1e-6 === Math.abs(p[0] - q[0]) < 1e-6) { if (!out.rooms[k - 1].includes(n)) out.rooms[k - 1].push(n); break; } } }
    return out;
  }
  /** how far stretch i of a way may be moved, [from, to], when it runs from one end to the other of `span`: up to what stands beside it, and on its own box at both ends */
  room(P, i, a, b, span) {
    const up = Math.abs(P[i][0] - P[i + 1][0]) < 1e-6, x = up ? 0 : 1, y = 1 - x, at = P[i][x], s = Math.min(span[0], span[1]), e = Math.max(span[0], span[1]); let lo = -Infinity, hi = Infinity;
    for (const n of P.rooms[i]) { const R = rect(n); lo = Math.max(lo, R[x]); hi = Math.min(hi, R[x + 2]); for (const w of this.walls(n)) if (w[y] < e - 1e-6 && w[y + 2] > s + 1e-6) { if (w[x + 2] <= at + 1e-6) lo = Math.max(lo, w[x + 2]); else if (w[x] >= at - 1e-6) hi = Math.min(hi, w[x]); } }
    for (const [n, here] of [[a, !i], [b, i === P.length - 2]]) if (here) { const R = rect(n); lo = Math.max(lo, R[x]); hi = Math.min(hi, R[x + 2]); }
    return [Math.min(lo, at), Math.max(hi, at)];
  }
}

/** for each stretch of a way, how far it may be moved sideways without touching anything */
export function slack(P, a, b, streets) { return P.slice(1).map((q, i) => { const up = Math.abs(P[i][0] - q[0]) < 1e-6, y = up ? 1 : 0, g = Math.max(...P.rooms[i].map(streets.gap), 0) / 2, s = Math.min(P[i][y], q[y]) - g, e = Math.max(P[i][y], q[y]) + g, [lo, hi] = streets.room(P, i, a, b, [s, e]), at = P[i][1 - y]; return Math.max(0, Math.min(at - lo, hi - at)); }); }
/** one way alone. free: its slack */
export function way(a, b, walls, gap, streets = new Streets(walls, gap)) { const P = streets.way(a, b); if (P) P.free = slack(P, a, b, streets); return P; }
/** the same way moved to one side, by a part of what is free there: t from -1 to 1. So several lines lie beside each other in one gap, and none touches a box */
export function aside(P, t) {
  const N = P.length - 1, by = P.free.map(f => f * t * .7), up = j => Math.abs(P[j + 1][0] - P[j][0]) < 1e-6; return P.map(([x, y], j) => { for (const k of [j - 1, j]) if (k >= 0 && k < N) { if (up(k)) x = P[j][0] + by[k]; else y = P[j][1] + by[k]; } return [x, y]; });
}
/** how long a way runs across what stands in a room */
export function crossed(P, walls) {
  let s = 0; for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], [u, v] = P[i]; for (const [a, b, c, d] of walls) { const w = Math.min(Math.max(x, u), c) - Math.max(Math.min(x, u), a), h = Math.min(Math.max(y, v), d) - Math.max(Math.min(y, v), b); if (Math.abs(x - u) < 1e-6) { if (x > a + 1e-6 && x < c - 1e-6 && h > 0) s += h; } else if (y > b + 1e-6 && y < d - 1e-6 && w > 0) s += w; } } return s;
}
