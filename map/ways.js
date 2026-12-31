// The way of a connecting line: like a road between houses, through the gaps between the boxes, never across a name, a sentence or a box that it doesn't belong to.
// A line climbs out of its box, through each box around it, to the one that holds both ends, and down again. In each of them it looks for the shortest way with few turns.
const OVER = 40;                                           // so many times longer may a detour be before a line crosses something after all

/** one box from the inside: walls = what stands in it, [x, y, x2, y2]; from = where the line begins, as [x, y] on the edge of `out` (or any place on that edge); to = a point, on the edge of `into` when there is one, or null: then any place on the own edge, the nearer to `aim` the better.
    With into and without to, any side of it will do. clip: the part of the room that is looked at. Gives the corners of the way */
export function through(room, walls, gap, from, out, to, into, aim, clip = room) {
  const [X0, Y0, X1, Y1] = room, h = gap / 2, xs = new Set([X0 + h, X1 - h]), ys = new Set([Y1 - h]);
  if (into && !to) { xs.add((into[0] + into[2]) / 2); ys.add((into[1] + into[3]) / 2); }
  for (const [a, b, c, d] of walls) { xs.add(a - h); xs.add(c + h); ys.add(b - h); ys.add(d + h); }
  for (const p of [from, to]) if (p) { xs.add(p[0]); ys.add(p[1]); }
  if (!from) { xs.add((out[0] + out[2]) / 2); ys.add((out[1] + out[3]) / 2); }
  const cut = (S, a, b) => { const L = [...S].filter(v => v >= a && v <= b).sort((p, q) => p - q); return L.filter((v, i) => !i || v - L[i - 1] > 1e-6); };
  const xl = cut(xs, clip[0], clip[2]), yl = cut(ys, clip[1], clip[3]), W = xl.length, H = yl.length, N = W * H;
  // how much a step to the right, and one down, costs for its length: dear where it would cross something
  const R = new Uint8Array(N), D = new Uint8Array(N), at = (L, v) => { let a = 0, b = L.length; while (a < b) { const m = a + b >> 1; if (L[m] < v) a = m + 1; else b = m; } return a; };
  for (const [a, b, c, d] of walls) {
    const i0 = at(xl, a + 1e-6), i1 = at(xl, c - 1e-6), j0 = at(yl, b + 1e-6), j1 = at(yl, d - 1e-6);
    for (let j = j0; j < j1; j++) for (let i = Math.max(0, i0 - 1); i < i1; i++) R[j * W + i] = 1;
    for (let i = i0; i < i1; i++) for (let j = Math.max(0, j0 - 1); j < j1; j++) D[j * W + i] = 1;
  }
  const best = new Float64Array(N * 2).fill(Infinity), back = new Int32Array(N * 2).fill(-1), heap = [], turn = gap * 3;                    // two states for each crossing: came along (0) or came up or down (1)
  const push = (k, c, b) => { if (c >= best[k] - 1e-9) return; best[k] = c; back[k] = b; let i = heap.push([c, k]) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  const side = (r, x, y) => !r ? -1 : x > r[0] && x < r[2] ? (y < r[1] + 1e-6 && y > r[1] - h - 1e-6 || y > r[3] - 1e-6 && y < r[3] + h + 1e-6 ? 1 : -1) : y > r[1] && y < r[3] && (x < r[0] + 1e-6 && x > r[0] - h - 1e-6 || x > r[2] - 1e-6 && x < r[2] + h + 1e-6) ? 0 : -1;        // beside an edge: 0 left or right, 1 above or below
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = xl[i], y = yl[j], s = side(out, x, y); if (s < 0) continue; if (from && (s ? Math.abs(x - from[0]) > 1e-6 || Math.abs(y - from[1]) > h + 1e-6 : Math.abs(y - from[1]) > 1e-6 || Math.abs(x - from[0]) > h + 1e-6)) continue;
    const mid = from ? 0 : s ? Math.abs(x - (out[0] + out[2]) / 2) / (out[2] - out[0]) : Math.abs(y - (out[1] + out[3]) / 2) / (out[3] - out[1]); push((j * W + i) * 2 + s, h + mid * gap, -1);
  }
  let end = -1, last = Infinity, end_at = null;
  while (heap.length) {
    const [c, k] = pop(); if (c > best[k] + 1e-9) continue; if (c >= last) break; const n = k >> 1, s = k & 1, i = n % W, j = (n - i) / W, x = xl[i], y = yl[j];
    if (to) { const t = side(into, x, y); if (t >= 0 && (t ? Math.abs(x - to[0]) < 1e-6 && Math.abs(y - to[1]) < h + 1e-6 : Math.abs(y - to[1]) < 1e-6 && Math.abs(x - to[0]) < h + 1e-6)) { const v = c + (t === s ? 0 : turn); if (v < last) { last = v; end = k; } } }
    else if (into) { const t = side(into, x, y); if (t >= 0) { const mid = t ? Math.abs(x - (into[0] + into[2]) / 2) / (into[2] - into[0]) : Math.abs(y - (into[1] + into[3]) / 2) / (into[3] - into[1]), v = c + h + mid * gap + (t === s ? 0 : turn); if (v < last) { last = v; end = k; end_at = t ? [x, y < (into[1] + into[3]) / 2 ? into[1] : into[3]] : [x < (into[0] + into[2]) / 2 ? into[0] : into[2], y]; } } }
    else for (const [on, t, ex, ey] of [[x - X0 < h + 1e-6, 0, X0, y], [X1 - x < h + 1e-6, 0, X1, y], [Y1 - y < h + 1e-6, 1, x, Y1]]) if (on) { const v = c + (t === s ? 0 : turn) + Math.abs(ex - aim[0]) + Math.abs(ey - aim[1]); if (v < last) { last = v; end = k; end_at = [ex, ey]; } }
    const go = (m, t, d, dear) => push(m * 2 + t, c + d * (dear ? OVER : 1) + (t === s ? 0 : turn), k);
    if (i + 1 < W) go(n + 1, 0, xl[i + 1] - x, R[n]); if (i) go(n - 1, 0, x - xl[i - 1], R[n - 1]);
    if (j + 1 < H) go(n + W, 1, yl[j + 1] - y, D[n]); if (j) go(n - W, 1, y - yl[j - 1], D[n - W]);
  }
  if (end < 0) return null; const P = []; for (let k = end; k >= 0; k = back[k]) { const n = k >> 1, i = n % W; P.push([xl[i], yl[(n - i) / W]]); } P.reverse();
  if (!from) { const [x, y] = P[0], s = side(out, x, y); P.unshift(s ? [x, y < (out[1] + out[3]) / 2 ? out[1] : out[3]] : [x < (out[0] + out[2]) / 2 ? out[0] : out[2], y]); } else P.unshift(from); P.push(to || end_at); return P;
}

/** only the corners: what lies on a straight stretch is left out */
export function corners(P) {
  const O = []; for (const p of P) { const q = O[O.length - 1], r = O[O.length - 2]; if (q && Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6) continue; if (r && (Math.abs(r[0] - q[0]) < 1e-6 && Math.abs(q[0] - p[0]) < 1e-6 || Math.abs(r[1] - q[1]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6)) O.pop(); O.push(p); } return O;
}

const BUSY = 500;                                          // with more in sight than that, no search: the way would come too late
/** looks near the two ends first, and in a wider part of the room only when something is crossed there */
function near(room, W, g, from, out, to, into, aim) {
  const goal = to ? [to[0], to[1], to[0], to[1]] : into || [Math.max(room[0], Math.min(room[2], aim[0])), Math.max(room[1], Math.min(room[3], aim[1])), Math.max(room[0], Math.min(room[2], aim[0])), Math.max(room[1], Math.min(room[3], aim[1]))], w = room[2] - room[0], t = room[3] - room[1]; let best = null;
  for (const part of [.04, .2, 1]) {
    const mx = w * part + 3 * g, my = t * part + 3 * g, c = [Math.max(room[0], Math.min(out[0], goal[0]) - mx), Math.max(room[1], Math.min(out[1], goal[1]) - my), Math.min(room[2], Math.max(out[2], goal[2]) + mx), Math.min(room[3], Math.max(out[3], goal[3]) + my)];
    const L = W.filter(([a, b, d, e]) => a < c[2] && d > c[0] && b < c[3] && e > c[1]); if (L.length > BUSY) break; const P = through(room, L, g, from, out, to, into, aim, c); if (!P) continue; best = P; if (!crossed(P, L)) break; if (c[0] === room[0] && c[1] === room[1] && c[2] === room[2] && c[3] === room[3]) break;
  }
  if (best) return best; const p = from || [out[2], (out[1] + out[3]) / 2], q = to || (into ? [into[0], (into[1] + into[3]) / 2] : [goal[0], goal[1]]), m = (p[0] + q[0]) / 2; return [p, [m, p[1]], [m, q[1]], q];
}

/** the way from box a to box b on the poster, as corners in its measure; null when one holds the other. Boxes are {X, Y, bw, bh, up, kids, deep, …} as draw.js lays them; walls(n) says what stands inside n, gap(n) how wide its gaps are.
    free: for each stretch, how far it may be moved sideways without touching anything */
export function way(a, b, walls, gap) {
  const U = [a], V = [b]; while (U[U.length - 1].deep > V[V.length - 1].deep) U.push(U[U.length - 1].up); while (V[V.length - 1].deep > U[U.length - 1].deep) V.push(V[V.length - 1].up);
  while (U[U.length - 1] !== V[V.length - 1]) { U.push(U[U.length - 1].up); V.push(V[V.length - 1].up); } if (U.length < 2 || V.length < 2) return null;
  const rect = n => [n.X, n.Y, n.X + n.bw, n.Y + n.bh], mid = n => [n.X + n.bw / 2, n.Y + n.bh / 2], room = U[U.length - 1], met = [];
  const climb = (L, aim) => { let P = [], at = null; for (let i = 1; i < L.length - 1; i++) { const W = walls(L[i]), p = near(rect(L[i]), W, gap(L[i]), at, rect(L[i - 1]), null, null, aim); met.push([W, rect(L[i]), gap(L[i]) / 2]); P.push(...p); at = p[p.length - 1]; } return [P, at]; };
  const A = climb(U, mid(V[V.length - 2])), B = climb(V, mid(U[U.length - 2])), W = walls(room), P = near(rect(room), W, gap(room), A[1], rect(U[U.length - 2]), B[1], rect(V[V.length - 2])); met.push([W, rect(room), gap(room) / 2]);
  const Q = corners([...A[0], ...P, ...B[0].reverse()]); Q.free = Q.slice(1).map((q, i) => clear(Q[i], q, met)); return Q;
}
function clear([x, y], [u, v], met) {
  const up = Math.abs(x - u) < 1e-6, at = up ? x : y, lo = up ? Math.min(y, v) : Math.min(x, u), hi = up ? Math.max(y, v) : Math.max(x, u); let d = Infinity;
  const line = (e, a, b, g) => { if (a < hi + g && b > lo - g) d = Math.min(d, Math.abs(e - at)); };      // a little beyond both ends, because what comes next is moved, too
  for (const [W, R, g] of met) for (const [a, b, c, e] of [...W, R]) if (up) { line(a, b, e, g); line(c, b, e, g); } else { line(b, a, c, g); line(e, a, c, g); } return d === Infinity ? 0 : d;
}
/** the same way moved to one side, by a part of what is free there: t from -1 to 1. So several lines lie beside each other in one gap, and none touches a box */
export function aside(P, t) {
  const N = P.length - 1, by = P.free.map(f => f * t * .7), up = j => Math.abs(P[j + 1][0] - P[j][0]) < 1e-6; return P.map(([x, y], j) => { for (const k of [j - 1, j]) if (k >= 0 && k < N) { if (up(k)) x = P[j][0] + by[k]; else y = P[j][1] + by[k]; } return [x, y]; });
}
/** how long a way runs across what stands in a room */
export function crossed(P, walls) {
  let s = 0; for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], [u, v] = P[i]; for (const [a, b, c, d] of walls) { const w = Math.min(Math.max(x, u), c) - Math.max(Math.min(x, u), a), h = Math.min(Math.max(y, v), d) - Math.max(Math.min(y, v), b); if (Math.abs(x - u) < 1e-6) { if (x > a + 1e-6 && x < c - 1e-6 && h > 0) s += h; } else if (y > b + 1e-6 && y < d - 1e-6 && w > 0) s += w; } } return s;
}
