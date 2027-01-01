// Many lines like a ribbon cable: each is one thin strand, and strands that go the same way lie side by side without a gap, so a cable is the thicker the more strands it has.
// ways.js says through which streets each line goes. Here it is decided in which order the strands lie in a street, so that one after the other leaves the cable without crossing the rest, and where exactly each lies.
const NEAR = 1e-5, PASSES = 3;
/** so many strands fill a street as wide as it is laid. A cable of more still gets thicker with each, but ever more slowly: eight times as many are twice as thick. Else a hundred of them in a wide empty street are a block, and no cable */
export const FULL = 7;
const slim = row => row > FULL ? (FULL / row) ** (2 / 3) : 1;
/** as many strands wide is a cable of n */
export const thick = n => n * slim(n);

/** one straight stretch of a strand. x: 0 when it runs up and down (its place is an x), 1 when it runs sideways. e: where it begins and ends on the poster, the lower number first; r: the same, as it lies now */
class Stretch {
  constructor(s, i) { const p = s.P[i], q = s.P[i + 1], up = Math.abs(p[0] - q[0]) < NEAR; this.s = s; this.i = i; this.x = up ? 0 : 1; this.at = this.pos = p[this.x]; const y = 1 - this.x; this.first = p[y] <= q[y]; this.e = this.first ? [p[y], q[y]] : [q[y], p[y]]; this.r = [...this.e]; }
  /** the stretch that follows at this end (0 the lower, 1 the higher), and to which side it goes: -1, 1, or 0 when the strand ends here on its box */
  next(end) { return this.s.L[this.i + ((end === 1) === this.first ? 1 : -1)]; }
  turn(end) { const n = this.next(end); return !n ? 0 : Math.abs(n.e[0] - this.at) < Math.abs(n.e[1] - this.at) ? 1 : -1; }
}
/** follows two strands from a stretch they share to where they part: [which of them lies lower there, seen from here (0: it doesn't matter), where that is, how the order there turns into the order here] */
function part(A, B, end) {
  let as = 1; for (; ;) {
    const d = A.e[end] - B.e[end], ta = A.turn(end), tb = B.turn(end), place = e => A.x ? [e, A.at] : [A.at, e];
    if (Math.abs(d) > NEAR) { const a = end ? d < 0 : d > 0; return [(a ? ta : -tb) * as, place((a ? A : B).e[end]), as]; }          // the one that leaves first lies on the side it leaves to
    if (ta !== tb || !ta) return [Math.sign(ta - tb) * as, place(A.e[end]), as];
    as *= end ? -ta : ta; [A, B, end] = [A.next(end), B.next(end), ta > 0 ? 1 : 0];                    // both turn together: the outer one stays the outer one
  }
}
/** which of two strands in one street lies lower. When their two ends want it differently they have to cross once: the same end decides along the whole street, so it stays at once */
function order(A, B) {
  if (A.street !== B.street) return (A.street - B.street) * 1e4; const l = part(A, B, 0), h = part(A, B, 1), first = (p, q) => p[0] + p[1] - q[0] - q[1] || p[0] - q[0], E = first(l[1], h[1]) <= 0 ? l : h, O = E === l ? h : l;
  if (E[0] || O[0]) return (E[0] || O[0]) * (E[0] * O[0] < 0 ? 1 : 100);      // 100: the other order would cost a crossing; 1: either costs one, or none
  return (A.s.sort < B.s.sort ? -1 : A.s.sort > B.s.sort ? 1 : A.s.key < B.s.key ? -1 : 1) * E[2];
}

/** lays all the strands [{key, sort, a, b, P}] beside each other. pitch(n): how wide a strand is in the box n at most. Afterwards each strand has Q, its corners; w, how wide each stretch is; L, its stretches, each with how many lie side by side there (row); cut, how much of each corner is cut off.
 *  It stops now and then, so that the page can go on */
export function* cables(strands, streets, pitch) {
  const all = []; for (const s of strands) { s.L = []; for (let i = 0; i + 1 < s.P.length; i++) { const t = new Stretch(s, i); t.full = t.pitch = Math.min(...s.P.rooms[i].map(pitch)) * (s.heavy || 1); s.L.push(t); all.push(t); } }
  for (const x of [0, 1]) { let n = 0, last = -Infinity; for (const t of all.filter(t => t.x === x).sort((a, b) => a.at - b.at)) { if (t.at - last > NEAR) n++; last = t.at; t.street = n; } }
  for (const t of all) t.span(0); const S = yield* line_up(all);
  for (let pass = 0; pass < PASSES; pass++) {
    let k = 0; for (const t of all) { t.span(pass); const [lo, hi] = streets.room(t.s.P, t.i, t.s.a, t.s.b, t.r), rim = Math.min(t.pitch * .6, (Math.min(t.at - lo, hi - t.at)) * .3); t.free = [lo + rim, hi - rim]; if (++k % 100 === 0) yield; }
    for (const L of S) yield* place(L);
    for (const t of all) { const [a, b] = [t.next(0), t.next(1)]; if (a || b) t.most = Math.min(a ? a.w * 5 : t.pitch, b ? b.w * 5 : t.pitch, a && b ? Math.max(a.w, b.w) * 1.5 : t.pitch); } for (const t of all) { t.pitch = Math.min(t.pitch, t.most ?? t.pitch, t.full * slim(t.row)); t.most = undefined; }      // no cable swells all at once, nor between two bends only because its street is wide there
  }
  let k = 0; for (const s of strands) {                     // what still touches something goes back to the middle of its street, where nothing stands
    for (const t of s.L) t.span(1); if (s.L.some(t => { const [lo, hi] = streets.room(s.P, t.i, s.a, s.b, t.r); return t.pos < lo - NEAR || t.pos > hi + NEAR; })) for (const t of s.L) t.pos = t.at;
    s.Q = s.P.map((p, j) => { const q = [...p]; for (const t of [s.L[j - 1], s.L[j]]) if (t) q[t.x] = t.pos; return q; }); s.w = s.L.map(t => t.w); if (++k % 100 === 0) yield;
  }
  bends(strands);
}
Stretch.prototype.span = function (pass) {                  // from the corner before to the corner after, as they lie now; before anything is laid, half a street more
  for (const end of [0, 1]) { const n = this.next(end), more = n ? pass ? n.w / 2 : n.pitch * 3.5 : 0; this.r[end] = (n ? n.pos : this.e[end]) + (end ? more : -more); } if (this.r[0] > this.r[1]) this.r.reverse();
};

/** those that turned off here together from a street that is in order already lie as they lay there, or just the other way round: rows of them, each in its order */
function* rows(g) {
  for (const end of [0, 1]) { const by = new Map(); for (const t of g) { const o = t.next(end); t.row[end] = 0; if (!o?.n) continue; const e = Math.round(t.e[end] / NEAR / 10), k = `${o.street} ${e} ${t.turn(end)}`, r = by.get(k); if (r) r.push(t); else by.set(k, [t]); }
    let n = 0; for (const r of by.values()) { n++; const as = r[0].turn(end) * (end ? -1 : 1); r.sort((a, b) => (a.next(end).n - b.next(end).n) * as); for (const t of r) t.row[end] = n; yield r; } }
}
/** the stretches of each direction, one street after the other, and in each the strands in their order. The fullest street is decided first, and the others follow from there */
function* line_up(L) {
  const by = new Map(); let k = 0; for (const t of L) { t.after = []; t.row = [0, 0]; t.left = t.load = 0; const s = t.street * 2 + t.x, g = by.get(s); if (g) g.push(t); else by.set(s, [t]); }
  const wait = [...by].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).map(x => x[1]); for (const g of wait) { g.seen = 0; for (const t of g) t.group = g; }
  while (wait.length) { let best = 0; for (let i = 1; i < wait.length; i++) if (wait[i].seen > wait[best].seen) best = i; const [g] = wait.splice(best, 1); k += wait.length / 4;      // next comes the one that most strands turn into from streets that are in order
    let n = 0; const link = (a, b, w) => { a.after.push(b, w); b.left++; b.load += w; a.load -= w / 1e3; }; for (const r of rows(g)) for (let i = 1; i < r.length; i++) link(r[i - 1], r[i], 100 * r.length);
    g.sort((a, b) => a.r[0] - b.r[0]); let live = []; for (const t of g) {
      live = live.filter(o => o.r[1] > t.r[0] + NEAR); for (const o of live) { if (++k > 6000) { k = 0; yield; } if (o.s === t.s || t.row[0] && t.row[0] === o.row[0] || t.row[1] && t.row[1] === o.row[1]) continue; k += 4; const v = order(o, t); if (v < 0) link(o, t, -v); else link(t, o, v); } live.push(t);
    }                                                       // one after the other, each when all that lie lower are there. In a ring that has no lowest one, the one that costs the fewest crossings
    const ready = g.filter(t => !t.left), rest = new Set(g); while (rest.size) {
      let t = ready.pop(); if (!t) for (const o of rest) if (!t || o.load < t.load) t = o; if (!rest.delete(t)) continue; t.n = ++n; for (const end of [0, 1]) { const o = t.next(end); if (o && !o.n) o.group.seen++; } const A = t.after; t.after = null; for (let i = 0; i < A.length; i += 2) { const o = A[i]; if (rest.has(o)) { o.load -= A[i + 1]; if (!--o.left) ready.push(o); } } k += A.length / 2 + 20; if (k > 4000) { k = 0; yield; }
    }
  } return [0, 1].map(x => L.filter(t => t.x === x).sort((a, b) => a.street - b.street || a.n - b.n));
}
/** how wide each is, and where it lies. S: in their order */
function* place(S) {
  let sky = [], k = 0; for (const t of S) { t.before = []; t.after = []; t.met = null; }      // only those that a stretch sees below itself matter: they keep away from what lies behind them
  for (const t of S) {
    const [a, b] = t.r; let lo = 0, hi = sky.length; while (lo < hi) { const m = lo + hi >> 1; if (sky[m][1] <= a + NEAR) lo = m + 1; else hi = m; } let e = lo; const put = [];
    for (; e < sky.length && sky[e][0] < b - NEAR; e++) { const [p, q, o] = sky[e]; if (o.s !== t.s && o.free[1] > t.free[0] + NEAR && o.met !== t) { o.met = t; t.before.push(o); o.after.push(t); } if (p < a) put.push([p, a, o]); if (q > b) put.push([b, q, o]); }
    put.push([a, b, t]); put.sort((x, y) => x[0] - y[0]); sky.splice(lo, e - lo, ...put); if (++k % 300 === 0) yield;
  }
  const gap = (a, b) => (a.w + b.w) / 2, same = (t, L) => L.filter(o => o.street === t.street), root = t => { while (t.top !== t) t = t.top = t.top.top; return t; };
  for (const t of S) t.w = t.pitch; for (let round = 0; round < 12; round++) {      // as wide as they may be; where a row of them doesn't fit between what stands on both sides, that row gets thinner
    let bad = 0; for (const t of S) { t.pos = t.free[0] + t.w / 2; t.from = null; t.less = 1; for (const o of t.before) if (o.pos + gap(o, t) > t.pos) { t.pos = o.pos + gap(o, t); t.from = o; } t.lo = t.from ? t.from.lo : t.free[0]; }
    for (let i = S.length - 1; i >= 0; i--) {              // the whole row is measured first and gets thinner once. Once for each strand in it, and nothing would be left of a row of three hundred
      const t = S[i], over = t.pos + t.w / 2, there = t.free[1] - t.lo; if (over > t.free[1] + NEAR && there > NEAR) { bad++; t.less = Math.min(t.less, there / (over - t.lo) * .999); } if (t.from) t.from.less = Math.min(t.from.less, t.less);
    } for (const t of S) t.w *= t.less; yield; if (!bad) break;
  }
  for (const t of S) { t.top = t; t.off = 0; const B = same(t, t.before); for (const o of B) { t.off = Math.max(t.off, o.off + gap(o, t)); root(o).top = t; } t.lone = !B.length; }
  for (const t of S) if (t.lone) { const A = same(t, t.after); if (A.length) t.off = Math.min(...A.map(o => o.off - gap(o, t))); } yield;
  const sums = new Map(); for (const t of S) { const r = root(t), s = sums.get(r) || [0, 0]; const l = t.e[1] - t.e[0]; s[0] += (t.at - t.off) * l; s[1] += l; sums.set(r, s); }      // the cable lies around the middle of its street
  for (const t of S) { const s = sums.get(root(t)); t.pos = s[0] / s[1] + t.off; }
  for (const t of S) { t.pos = Math.max(t.pos, t.free[0] + t.w / 2); for (const o of t.before) t.pos = Math.max(t.pos, o.pos + gap(o, t)); }
  for (const t of [...S].reverse()) { t.pos = Math.min(t.pos, t.free[1] - t.w / 2); for (const o of t.after) t.pos = Math.min(t.pos, o.pos - gap(o, t)); }
  for (const t of S) t.pos = Math.max(t.pos, t.free[0] + t.w / 2);
  for (const t of S) t.low = 1 + t.before.reduce((m, o) => Math.max(m, o.low), 0); for (const t of [...S].reverse()) t.high = 1 + t.after.reduce((m, o) => Math.max(m, o.high), 0); for (const t of S) t.row = t.low + t.high - 1;      // how many lie side by side here
}

/** corners are cut at 45 degrees; the further out a strand lies in the bend, the more, so that the strands stay side by side there too */
function bends(strands) {
  const all = new Map(), free = (t, d) => Math.max(0, (d > 0 ? t.free[1] - t.pos : t.pos - t.free[0]) - t.w / 2); for (const s of strands) { s.cut = s.Q.map(() => 0); for (let j = 1; j < s.L.length; j++) {
    const p = s.L[j - 1], q = s.L[j], [u, v] = p.x ? [q, p] : [p, q], side = (t, o) => Math.sign(t.e[0] + t.e[1] - 2 * o.at), h = side(v, u), d = side(u, v), k = [u.street, v.street, h, d].join(); let L = all.get(k); if (!L) all.set(k, L = []);
    L.push({ s, j, u, v, h, d, far: -h * u.pos - d * v.pos, room: free(u, h) + free(v, d), least: Math.min(...[p, q].map((t, i) => Math.hypot(s.Q[j - 1 + i][0] - s.Q[j + i][0], s.Q[j - 1 + i][1] - s.Q[j + i][1]) * (t.i && t.i < s.L.length - 1 ? .5 : .8))) });
  } }
  for (const L of all.values()) { const o = L.reduce((m, c) => c.far < m.far ? c : m), c = Math.min(o.u.pitch * 3, o.room * .8); for (const x of L) x.s.cut[x.j] = Math.max(0, Math.min(x.least, x.room * .9, c + (x.far - o.far) / 2 * .586)); }
}
/** the strand as it is drawn: its corners with the cuts, [[x, y], …], and for each piece between them how wide it is and how many lie side by side */
export function outline(s) {
  const P = [s.Q[0]], W = [], R = [], add = (p, w, r) => { P.push(p); W.push(w); R.push(r); }; for (let j = 1; j < s.Q.length; j++) {
    const a = s.Q[j - 1], b = s.Q[j], c = s.cut[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = s.L[j - 1], u = s.L[j]; if (!c || !l) { add(b, t.w, t.row); continue; }
    const n = s.Q[j + 1], m = Math.hypot(n[0] - b[0], n[1] - b[1]) || 1; add([b[0] + (a[0] - b[0]) * c / l, b[1] + (a[1] - b[1]) * c / l], t.w, t.row); add([b[0] + (n[0] - b[0]) * c / m, b[1] + (n[1] - b[1]) * c / m], Math.min(t.w, u.w), Math.min(t.row, u.row));
  } return [P, W, R];
}
