// The lines on the map: which there are, when their ways are looked for, and how they are painted. They lie on a sheet of their own over the boxes, so a tap that shows other lines paints no box anew.
// Each line runs to the very box, at every distance, through the gaps between the boxes (ways.js). How MANY of them lie is a word in the files: [draw] together = "cable", side by side like a ribbon cable (cables.js), or "apart", each by itself.
import { aside, slack, Streets } from './ways.js';
import { between, heavy, unread } from './between.js';
import { cables, FULL, outline, thick } from './cables.js';
const TOGETHER = 'cable';                                 // what holds when nobody says it
const INK = '#16161a', NONE = new Set(), holds = (a, b) => { while (b && b !== a) b = b.up; return !!b; };      // a box and what lies in it: the nesting shows that, a line would only cross it
const up = (a, b) => { while (a.deep > b.deep) a = a.up; while (b.deep > a.deep) b = b.up; while (a !== b) { a = a.up; b = b.up; } return a; };
/** the two neighbours in the box around both that a and b lie in, or are */
const parting = (a, b) => { const r = up(a, b); while (a.up !== r) a = a.up; while (b.up !== r) b = b.up; return [a, b]; };
export const home = n => { while (n && !n.sub && n.border === undefined) n = n.up; return n || null; };         // the repository around a box; null: the opened one
/** a line between two repositories, seen from outside: it runs from border to border, and all of one sort are one line. The outermost repository around each end; an end that lies in none is the largest box that holds it and not the other */
export const outside = (a, b) => { const r = up(a, b), end = n => { let kid = n, own = null; for (let x = n; x && x !== r; x = x.up) { kid = x; if (home(x) === x) own = x; } return own || kid; }; return [end(a), end(b)]; };
/** the lines of a box itself, seen from outside: from its own border to its neighbour at the level where the two part. a lies in it (or is it), b doesn't */
export const beyond = (box, b) => { const r = up(box, b); while (b.up && b.up !== r) b = b.up; return b; };
/** does this line stand for that one? Which box is chosen decides between which boxes a line is drawn: those around its two ends, or the ends themselves */
const stands = (p, w) => !!w.a && p.sort === w.sort && [[p.a, w.a], [p.b, w.b]].every(([m, n]) => holds(m, n) || holds(n, m));
export const FEW = 12;                                    // a tapped box with no more lines than this shows each of them, from end to end; one with more shows its neighbours
const plain = s => String(s).replace(/_/g, ' ');
/** was this side built for another version than the other end is now? 2: yes, 1: nobody knows, 0: no, or nothing is said about it */
const odd = l => !l.built || l.built.fits ? 0 : l.built.fits === false ? 2 : 1;
export const ODD = ['', '#55555f', '#a63a00'];

/** do two ways run through the same places? */
const alike = (P, Q) => P.length === Q.length && P.every((p, i) => Math.abs(p[0] - Q[i][0]) < 1e-6 && Math.abs(p[1] - Q[i][1]) < 1e-6);
const layer = () => ({ pairs: null, job: null, made: null, L: [], paths: [] });
export class Strands {
  // two layers: all lines that one wants to see (all), laid once, and those of the chosen box (own), laid anew over them with each choice
  constructor(map) { this.map = map; this.all_of = layer(); this.own_of = layer(); this.paths = []; this.anew(); this.shown = []; }
  /** the poster is laid out anew: every way is looked for again, unless same() finds that no box has moved */
  anew() { this.before = this.roads && { roads: this.roads, found: this.found, at: this.at_of }; this.streets = new Streets(n => this.map.walls(n), n => this.map.gutter(n), n => this.weight(n)); this.roads = new Map(); this.found = 0; this.heft = null; this.flows = new WeakMap(); this.others(); this.pairs = null; }
  /** now every box has its place. If all stand where they stood, the ways and the lines stay, too, and only learn who their boxes are now */
  same() {
    const by = new Map(); let h = 0; for (const n of this.map.each()) { by.set(n.path, n); for (const v of [n.X, n.Y, n.bw, n.bh]) h = (Math.imul(h, 31) + Math.round(v * 64)) | 0; } const o = this.before, at = `${by.size} ${h}`; this.before = null; this.at_of = at;
    if (o && o.at === at) { this.found = o.found; for (const [k, r] of o.roads) { const a = by.get(r.a.path), b = by.get(r.b.path); if (a && b) this.roads.set(k, { ...r, a, b }); } } else { for (const X of [this.all_of, this.own_of]) Object.assign(X, layer()); this.gather(); }
  }
  get pairs() { const A = this.all_of.pairs, B = this.own_of.pairs; return A && B ? A.length && B.length ? A.concat(B) : A.length ? A : B : null; }
  set pairs(v) { for (const X of [this.all_of, this.own_of]) { X.pairs = v; X.job = null; } this.dirty = true; }
  /** another box is chosen, or other sorts are wanted: the lines there are stay in sight until the new ones lie, so none goes and comes again */
  others() { const { names, across, net } = this.map, k = `${names ? [...names].join('\n') : '-'} ${!!across} ${net ? [...net].join('\n') : ''}`; if (k !== this.all_of.of) Object.assign(this.all_of, { of: k, pairs: null, job: null }); Object.assign(this.own_of, { pairs: null, job: null }); this.dirty = true; this.thread = null; this.over = null; if (this.map.large) this.map.large.lifted = null; this.stamp = (this.stamp || 0) + 1; }
  /** something was read in n: what runs there is looked for again, the rest stays as it lies. As long as the files are still coming in, what they bring waits for the last one (null): else the lines would begin anew with each */
  changed(n, inside = true) {
    if (n) { if (inside) { this.streets.forget(n); (this.moved ??= new Set()).add(n); } (this.late ??= new Set()).add(n); if (this.map.world?.reader && !this.map.world.reader.filled) return; }
    if (this.all_of.job) return;                           // the first lines are nearly there: they are shown, and then what is new
    const some = n => n.links.length > 0 || n.kids.some(some), L = [...this.late || []].filter(n => some(n) || (this.pairs || []).some(p => holds(n, p.a) || holds(n, p.b))); this.late = null; if (!L.length) return;
    const M = this.moved || NONE, within = n => { while (n = n.up) if (M.has(n)) return true; return false; }; this.moved = null; this.pairs = null; this.heft = null;
    for (const [k, r] of this.roads) if (within(r.a) || within(r.b)) this.roads.delete(k); else if (r.P && r.P.turned !== this.streets.turned(...parting(r.a, r.b))) r.again = true;      // nothing has moved in the boxes a way runs through: it stays. Does it lead to the other end now, because that one got heavier, it is looked for again, and mostly found as it was
  }
  /** how many lines hang on n and on what lies in it */
  weight(n) { if (!this.heft) { this.heft = new Map(); const more = n => { for (; n; n = n.up) this.heft.set(n, (this.heft.get(n) || 0) + 1); }; for (const x of this.map.each()) for (const l of x.links) { more(x); more(l.to); } } return this.heft.get(n) || 0; }
  /** cable or apart? The innermost box around both ends that says it (room), or one further out; then the form of the link */
  together(room, l) { if (l.name === 'moves') return 'apart'; for (let n = room; n; n = n.up) if (n.draw?.together) return n.draw.together; return l.together || TOGETHER; }
  pitch(n) { return this.map.gutter(n) / FULL; }

  /** which kids of a box are connected with each other, by how many lines that stand in the files. What is only found in a text comes later, and would move the map */
  flow(n) {
    const above = n => { const L = []; for (; n; n = n.up) L.push(n); return L; }, root = above(n).pop(); let all = this.flows.get(root); if (all) return all.get(n); this.flows.set(root, all = new Map());      // the map may be getting ready for a folder that isn't shown yet
    for (const x of this.map.each(root)) for (const l of x.links) {
      if (l.found || x.ghost || l.to.ghost) continue; const A = above(x), B = above(l.to); let r = null; while (A.length && B.length && A[A.length - 1] === B[B.length - 1]) { r = A.pop(); B.pop(); } if (!r || !A.length || !B.length || this.together(r, l) === 'apart') continue;
      const a = A[A.length - 1], b = B[B.length - 1], k = a.path + '\n' + b.path; let F = all.get(r); if (!F) all.set(r, F = new Map()); const o = F.get(k); if (o) o[2]++; else F.set(k, [a, b, 1]);
    } return all.get(n);
  }
  /** The streets inside a box grow with what runs through them. Decided once, when the map is laid out: so a tap never moves a box. L: what stands inside, w and h: how large that is; gives the new width and height.
   *  A street as it is laid holds FULL strands, so only where more run together anything moves; and the order of the boxes stays */
  widen(n, L, w, h) {
    const F = this.flow(n); if (!F || L.length > 200) return [w, h]; let all = 0; for (const f of F.values()) all += f[2]; if (all <= FULL) return [w, h];
    const m = Math.max(9, Math.sqrt(w * h) * .012), g = Math.min(n.gap, 2 * m), one = g / FULL, R = { X: -m, Y: -m, bw: w + 2 * m, bh: h + 2 * m, deep: 0 }, at = new Map(L.map(k => [k, { X: k.rx, Y: k.ry, bw: k.w, bh: k.h, deep: 1, up: R, k }])), B = [...at.values()], W = B.map(b => [b.X, b.Y, b.X + b.bw, b.Y + b.bh]), T = new Streets(() => W, () => g), runs = [new Map(), new Map()];
    for (const [a, b, c] of F.values()) { const p = at.get(a), q = at.get(b), P = p && q && T.way(p, q); if (P) for (let i = 0; i + 1 < P.length; i++) { const x = Math.abs(P[i][0] - P[i + 1][0]) < 1e-6 ? 0 : 1, e = [P[i][1 - x], P[i + 1][1 - x]].sort((a, b) => a - b), k = P[i][x].toFixed(4), S = runs[x].get(k) || []; S.push({ e, c, free: T.room(P, i, p, q, e) }); runs[x].set(k, S); } }
    const size = [w, h]; for (const x of [0, 1]) {
      const cuts = []; for (const S of runs[x].values()) for (const s of S) { const with_it = S.filter(o => o.e[0] <= s.e[0] && o.e[1] > s.e[0]), c = with_it.reduce((v, o) => v + o.c, 0); if (c <= FULL) continue; const lo = Math.max(...with_it.map(o => o.free[0])), hi = Math.min(...with_it.map(o => o.free[1])), more = Math.min(thick(c) * one * 1.1 + one, size[x] * .2) - (hi - lo); if (more > 0) cuts.push({ lo, hi, more, e: [Math.min(...with_it.map(o => o.e[0])), Math.max(...with_it.map(o => o.e[1]))] }); }
      if (!cuts.length) continue; const lo = x ? 'Y' : 'X', far = x ? 'bh' : 'bw', side = x ? 'X' : 'Y', long = x ? 'bw' : 'bh', on = (b, c) => b[side] < c.e[1] && b[side] + b[long] > c.e[0], S = [...B].sort((a, b) => a[lo] - b[lo]); let last = 0, end = size[x];
      const left = c => Math.max(0, ...S.filter(b => b.by !== undefined && on(b, c) && Math.abs(b[lo] + b[far] - c.lo) < 1e-4).map(b => b.by)) + c.more; for (const b of S) b.by = undefined;
      for (const b of S) { for (const c of cuts) if (on(b, c) && Math.abs(b[lo] - c.hi) < 1e-4) last = Math.max(last, left(c)); b.by = last; }
      for (const b of S) { b.k[x ? 'ry' : 'rx'] += b.by; end = Math.max(end, b[lo] + b[far] + b.by); } for (const c of cuts) if (c.hi >= size[x] + m - 1e-4) end = Math.max(end, size[x] + left(c)); size[x] = end;
    } return size;
  }

  /** the pairs of boxes that are connected now. Two relationships of one sort between the same two boxes are one line. sum: it stands for all that run between the two, or in them; count: how many those are */
  pairs_of(part) {
    const { names, ghosts, across } = this.map, here = part === 'all' ? null : this.map.here, wanted = (n, l) => (names ? names.has(l.name) : across && !l.found) && (!across || home(n) !== home(l.to)), L = [], seen = new Map(), mine = n => { while (n) { if (n === here) return true; n = n.up; } return false; };
    const add = (a, b, l, own, sum = false) => { if (across && !own) { [a, b] = outside(a, b); sum = true; } const k = a.path + '\n' + b.path, key = k + '\n' + l.name, o = seen.get(key); if (o) { o.count++; o.odd = Math.max(o.odd, odd(l)); if (l.says && !o.says.includes(l.says)) o.says.push(l.says); return; } const p = { a, b, link: l, own, road: k, key, sort: l.name, count: 1, sum, odd: odd(l), says: l.says ? [l.says] : [], colour: this.map.colour(l.colour || INK), together: this.together(up(a, b), l) }; seen.set(key, p); L.push(p); };
    const own = []; if (here || names || across) for (const n of this.map.each()) for (const l of n.links) { const a = !!here && mine(n), b = !!here && mine(l.to); if (a !== b && !(a && this.map.told_by(n).has(l)) && !holds(n, l.to) && !holds(l.to, n)) own.push([n, l, a]); else if (part !== 'own' && wanted(n, l)) add(n, l.to, l, false); }
    const many = new Set(own.map(([n, l]) => [n.path, l.to.path, l.name].join('\n'))).size > FEW; for (const [n, l, out] of own) if (!many) add(n, l.to, l, true); else if (out) add(here, beyond(here, l.to), l, true, true); else add(beyond(here, n), here, l, true, true);
    if (part === 'all' && this.map.net) { const left = unread(this.map.each()); for (const o of between(this.map.each(), this.map.net)) { const u = left(o.a), [wide, open] = heavy(o, u), k = o.a.path + '\n' + o.b.path; L.push({ a: o.a, b: o.b, link: o.link, own: false, road: k, key: `${k}\n${o.link.name}\nnet`, sort: o.link.name, count: o.count, sum: true, odd: 0, says: [], colour: this.map.colour(o.link.colour || INK), together: 'cable', net: { files: o.files.size, tests: o.tests.size, left: u }, heavy: wide, dashed: open }); } }
    if (part !== 'all') for (const x of ghosts || []) if (x.from) add(x.from, x, { name: 'moves', colour: x.ink, dashed: true, says: '' }, true); return L.sort((p, q) => p.own - q.own);
  }
  /** looks for the ways and lays the strands, as far as the time allows; true when all is there. Nothing waits for it. Each way is found once. The lines of the chosen box come first */
  paved(end) {
    for (const [part, X] of [['own', this.own_of], ['all', this.all_of]]) {
      if (!X.pairs) { X.pairs = part === 'all' && !this.map.names && !this.map.across && !this.map.net ? [] : this.pairs_of(part); X.job = null; }
      for (const p of X.pairs) { let r = this.roads.get(p.road); if (!r || r.again) { if (performance.now() > end) return false; const P = this.streets.way(p.a, p.b); if (r && alike(P, r.P)) { r.P.turned = P.turned; r.again = false; } else this.roads.set(p.road, r = { a: p.a, b: p.b, P, n: ++this.found }); } p.P = r.P; p.n = r.n; }
      const made = X.pairs.map(p => p.key + p.n + p.own + p.together + (p.net ? p.heavy.toFixed(1) + p.dashed : '')).join('\n');
      if (made === X.made) { const by = new Map(X.pairs.map(p => [p.key, p])); for (const o of X.L) { const p = by.get(o.key); if (p) for (const k of ['a', 'b', 'link', 'count', 'odd', 'says', 'net']) o[k] = p[k]; } if (part === 'own') this.gather(false); X.stands = X.pairs; continue; }      // the same lines on the same ways lie where they lay
      if (!X.pairs.length) { Object.assign(X, { made, L: [], paths: [], stands: X.pairs }); this.gather(); continue; }
      X.job ??= this.lay(X); for (; ;) { if (X.job.next().done) break; if (performance.now() >= end) return false; } X.job = null; X.made = made; X.stands = X.pairs; if (part === 'all' && this.late && this.map.world.reader?.filled) { this.changed(null); if (!X.pairs) return false; }
    }
    this.dirty = false; this.wait?.(); return true;
  }
  /** when all lines lie, or after so many milliseconds: what can wait begins then, for reading and laying at once make both slow */
  laid(most) { return new Promise(f => { if (!this.dirty) return f(); const t = setTimeout(f, most), was = this.wait; this.wait = () => { this.wait = null; clearTimeout(t); was?.(); f(); }; }); }
  *lay(X) {
    const L = X.pairs.filter(p => p.P), C = L.filter(p => p.together !== 'apart'), A = L.filter(p => p.together === 'apart'); yield* cables(C, this.streets, n => this.pitch(n));
    for (const [i, p] of A.entries()) { p.P.free ??= slack(p.P, p.a, p.b, this.streets); p.Q = aside(p.P, ((i * 3) % 7 - 3) / 3); p.gap = this.map.gutter(p.a.up || p.a); yield; }      // several in the same gap lie beside each other
    X.paths = this.paths_of(C); X.L = L; this.gather();
  }
  /** both layers as one: what a tap can meet, and what is painted. A line of the chosen box counts once, though it lies in both */
  gather(anew = true) {
    const h = this.map.here, O = this.own_of.L; this.shown = [...h && O.length ? this.all_of.L.filter(p => holds(h, p.a) === holds(h, p.b)) : this.all_of.L, ...O]; this.paths = [...this.all_of.paths, ...this.own_of.paths]; if (anew) this.stamp = (this.stamp || 0) + 1;
    if (this.hold && !this.thread) { const f = this.hold, p = O.find(p => p.sort === f.link.name && p.a.path === f.from.path && p.b.path === f.to.path) || this.shown.find(p => p.sort === f.link.name && p.a.path === f.from.path && p.b.path === f.to.path); if (p) { this.thread = { lines: [p], line: p, beside: [p], at: holds(h, p.a) ? p.Q[0] : p.Q[p.Q.length - 1] }; this.stamp++; } }
  }
  /** do all the lines stand that one wants to see? Those of a chosen box are laid by themselves and don't count here */
  get all_stand() { const X = this.all_of; return !this.dirty || !!X.pairs && X.stands === X.pairs; }
  get ready() { return !this.dirty && !this.paving; }
  /** goes on looking between the pictures, a little at a time; less while the map is being moved */
  pave() { if (this.paving) return; const go = () => { this.paving = 0; const t = performance.now(), was = this.stamp, done = this.paved(t + (t - (this.since || 0) > 300 ? this.shown.length ? 28 : 45 : 9)); if (done || was !== this.stamp) this.map.draw(true); if (!done) this.paving = setTimeout(go, 3); }; this.paving = setTimeout(go, 3); }

  // ---- painting
  /** strands of one colour and one width are painted in one go. Widths that differ by a hair count as one */
  paths_of(C) {
    const all = new Map(); for (const s of C) {
      const [P, W, rows] = outline(s); let open = null; for (let i = 0; i < W.length; i++) { const step = Math.round(Math.log(Math.max(W[i], 1e-9)) * 12), row = Math.round(Math.log2(rows[i]) * 2), k = `${s.own} ${!!(s.dashed ?? s.link.dashed)} ${step} ${row} ${s.colour}`; let p = all.get(k); if (!p) all.set(k, p = { own: s.own, dashed: !!(s.dashed ?? s.link.dashed), colour: s.colour, w: Math.exp(step / 12), row: 2 ** (row / 2), path: new Path2D() }); if (p !== open) p.path.moveTo(...P[i]); p.path.lineTo(...P[i + 1]); open = p; }
      s.drawn = [P, W];
    } const many = new Map(); for (const s of C) many.set(s.colour, (many.get(s.colour) || 0) + 1); return [...all.values()].sort((a, b) => a.own - b.own || many.get(a.colour) - many.get(b.colour));      // from afar one sees the colour that most of them have
  }
  /** over the picture of the boxes. The sheet is painted anew when one stands still or when that is quick; else the last one is moved and enlarged along with the hand */
  paint(g) {
    if (this.map.since > this.map.pic?.stamp) return; if (this.map.large) { this.map.large.paint(g); return; } if (this.dirty && !this.paving && !this.paved(performance.now() + 20)) this.pave(); if (!this.shown.length) { this.sheet = null; return; }
    const m = this.map, { cam } = m, now = performance.now(), o = this.sheet, same = o && o.stamp === this.stamp; if (!this.at || this.at.x !== cam.x || this.at.y !== cam.y || this.at.s !== cam.s) { this.since = this.at ? now : 0; this.at = { ...cam }; }
    const still = same && o.w === m.W && o.h === m.H && o.cam.x === cam.x && o.cam.y === cam.y && o.cam.s === cam.s; if (!still && (!same || this.cost < 9 || now - this.since > 90)) { const c = o && o.c.width === m.c.width && o.c.height === m.c.height ? o.c : m.sheet(), h = c.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, c.width, c.height); this.all(h); this.sheet = { c, w: m.W, h: m.H, cam: { ...cam }, stamp: this.stamp }; this.cost = performance.now() - now; }
    else if (!still) m.draw(true); const p = this.sheet, k = cam.s / p.cam.s; g.drawImage(p.c, cam.x - p.cam.x * k, cam.y - p.cam.y * k, p.w * k, p.h * k);
  }
  all(g) {
    const { cam, d } = this.map, s = cam.s, pale = !!this.map.here && this.shown.some(p => p.own), on = () => g.setTransform(d * s, 0, 0, d * s, d * cam.x, d * cam.y), thin = 1 / s, wide = (w, row = 1) => w * s > 4 ? w * .82 : Math.max(w * 1.04, thin * Math.max(1, 1 + Math.min(1.4, Math.log2(row) / 5) - row * w * s));      // near by a hair stays free between two strands, from afar they are one band, and a thick cable never gets as thin as one line
    g.globalAlpha = this.thread ? .22 : 1; g.lineJoin = 'round'; g.lineCap = 'butt'; on(); g.strokeStyle = '#fff';
    for (const p of this.paths) { g.lineWidth = wide(p.w, p.row) + 2 * thin; g.stroke(p.path); }
    for (const p of this.paths) { const w = wide(p.w, p.row); g.lineWidth = w; g.strokeStyle = pale && !p.own ? this.map.tint(p.colour, .45) : p.colour; g.setLineDash(p.dashed && w * s > 6 ? [w * 12, w * .6] : []); g.stroke(p.path); } g.setLineDash([]);
    g.setTransform(d, 0, 0, d, 0, 0); this.heads(g, this.shown.filter(p => p.drawn && !p.apart && p.together !== 'apart'), pale); const many = this.pairs?.length > 60; for (const p of this.shown) if (p.together === 'apart') this.road(g, p.Q, p.gap, p.colour, p.link.dashed, p.own ? 2.4 : many ? 1.3 : 1.8);
    for (const p of this.shown) if (p.odd && p.Q) this.sign(g, p);
    g.globalAlpha = 1; if (this.thread) this.bright(g, this.thread.lines);
  }
  /** these lines stand out of all others */
  bright(g, L) {
    const { cam, d } = this.map, s = cam.s, thin = 1 / s; g.lineJoin = 'round'; g.lineCap = 'butt'; g.setTransform(d * s, 0, 0, d * s, d * cam.x, d * cam.y);
    for (const [c, more] of [[INK, 5], ['#fff', 2.6], [null, 0]]) for (const p of L) { g.strokeStyle = c || p.colour; const [P, W] = p.drawn || [p.Q, []], w = Math.max(0, ...W); g.lineWidth = Math.max(w * s > 4 ? w * .82 : w * 1.04, 1.6 * thin) + more * thin; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); }
    g.setTransform(d, 0, 0, d, 0, 0); this.heads(g, L.filter(p => p.drawn), false);
  }
  /** the line the pointer rests on, over the picture of all of them */
  shine(g) { if (!this.map.large && this.over && !this.thread && this.shown.includes(this.over)) this.bright(g, this.along); }
  /** where a strand begins there is a dot, where it ends an arrow. Where so many end beside each other that no arrow could be seen, one stands for its neighbours */
  heads(g, L, pale) {
    const { cam: { x: X, y: Y, s }, W, H } = this.map, taken = new Set(), by = new Map(), few = L.length <= 60; for (const p of [...L].reverse()) {
      const [P, V] = p.drawn, N = P.length - 1, z = [X + P[N][0] * s, Y + P[N][1] * s], a = [X + P[N - 1][0] * s, Y + P[N - 1][1] * s], o = [X + P[0][0] * s, Y + P[0][1] * s], w = V[N - 1] * s, c = pale && !p.own ? this.map.tint(p.colour, .45) : p.colour; let q = by.get(c); if (!q) by.set(c, q = new Path2D());
      const free = ([x, y]) => { if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return false; const k = Math.round(x / 4) + ' ' + Math.round(y / 4); if (w < 4 && taken.has(k)) return false; taken.add(k); return true; };
      const far = Math.hypot(z[0] - a[0], z[1] - a[1]), e = Math.min(Math.max(few ? 6 : 3.5, w * 1.5), Math.max(3, far)); if (e >= 3 && free(z)) { const t = Math.atan2(z[1] - a[1], z[0] - a[0]); q.moveTo(...z); q.lineTo(z[0] - Math.cos(t - .48) * e, z[1] - Math.sin(t - .48) * e); q.lineTo(z[0] - Math.cos(t + .48) * e, z[1] - Math.sin(t + .48) * e); q.closePath(); }
      const r = Math.max(few ? 1.8 : 1, V[0] * s * .6); if (free(o)) { q.moveTo(o[0] + r, o[1]); q.arc(...o, r, 0, 7); }
    } for (const [c, q] of by) { g.fillStyle = c; g.fill(q); }
  }
  /** a line whose other end has moved on says so by itself, in the middle of its longest piece: "!", or "?" where nobody knows */
  sign(g, p) {
    const { x: X, y: Y, s } = this.map.cam; let far = -1, at = null; for (let i = 1; i < p.Q.length; i++) { const [a, b] = [p.Q[i - 1], p.Q[i]], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > far) { far = l; at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } }
    const x = X + at[0] * s, y = Y + at[1] * s, r = Math.max(2.5, Math.min(8, far * s * .3)); if (x < -r || y < -r || x > this.map.W + r || y > this.map.H + r) return;
    g.fillStyle = ODD[p.odd]; g.strokeStyle = '#fff'; g.lineWidth = Math.min(1.6, r * .4); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); if (r < 5) return; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; this.map.write(p.odd === 2 ? '!' : '?', x, y + r * .08, r * 1.6, true, false, g); g.textAlign = 'left';
  }
  /** one line by itself */
  road(g, L, gap, c, dashed, wide) {
    const { cam: { x: X, y: Y, s }, W, H } = this.map, N = L.length - 1, Q = L.map(([x, y]) => ({ x: X + x * s, y: Y + y * s })); if (Math.max(...Q.map(q => q.x)) < 0 || Math.min(...Q.map(q => q.x)) > W || Math.max(...Q.map(q => q.y)) < 0 || Math.min(...Q.map(q => q.y)) > H) return;
    const w = Math.min(wide * 1.6, Math.max(1, Math.min(wide, gap * s * .3))), z = Q[N], a = Q[N - 1], t = Math.atan2(z.y - a.y, z.x - a.x), e = Math.min(5 + w * 2.2, Math.max(4, Math.hypot(z.x - a.x, z.y - a.y))), r = Math.min(10, gap * s * .5);
    g.lineJoin = 'round'; for (const [col, W] of [['#fff', w + 2.4], [c, w]]) { g.setLineDash(dashed && col === c ? [7, 5] : []); g.strokeStyle = col; g.lineWidth = W; g.beginPath(); g.moveTo(Q[0].x, Q[0].y); for (let j = 1; j < N; j++) g.arcTo(Q[j].x, Q[j].y, Q[j + 1].x, Q[j + 1].y, Math.min(r, Math.hypot(Q[j].x - Q[j - 1].x, Q[j].y - Q[j - 1].y) / 2, Math.hypot(Q[j].x - Q[j + 1].x, Q[j].y - Q[j + 1].y) / 2)); g.lineTo(z.x - Math.cos(t) * e * .6, z.y - Math.sin(t) * e * .6); g.stroke(); }
    g.setLineDash([]); g.fillStyle = c; g.beginPath(); g.moveTo(z.x, z.y); g.lineTo(z.x - Math.cos(t - .42) * e, z.y - Math.sin(t - .42) * e); g.lineTo(z.x - Math.cos(t + .42) * e, z.y - Math.sin(t + .42) * e); g.closePath(); g.fill();
    g.beginPath(); g.arc(Q[0].x, Q[0].y, w * 1.1, 0, 7); g.fill();
  }

  // ---- a tap on a strand: it is lifted, and says what it connects
  /** the strand nearest to this place of the screen, at most r away. Where thin ones lie side by side: beside holds all of them; more than fill a street are one cable, and are lifted together */
  near(x, y, r, only = null) {
    if (this.map.large) return this.map.large.near(x, y, r);
    const { x: X, y: Y, s } = this.map.cam; let best = null; for (const p of this.shown) if (!only || only.has(p.key) || [...only.values()].some(w => stands(p, w))) for (let i = 1; i < p.Q.length; i++) {
      const [a, b] = [p.Q[i - 1], p.Q[i]].map(q => [X + q[0] * s, Y + q[1] * s]), dx = Math.max(Math.min(a[0], b[0]) - x, 0, x - Math.max(a[0], b[0])), dy = Math.max(Math.min(a[1], b[1]) - y, 0, y - Math.max(a[1], b[1])), f = Math.hypot(dx, dy); if (f <= Math.max(r, (p.w?.[i - 1] || 0) * s / 2) && (!best || f < best.f - 1e-6 || f < best.f + 1e-6 && p.own > best.p.own)) best = { p, i: i - 1, f };
    }
    if (!best) return null; const { p, i } = best, at = [(x - X) / s, (y - Y) / s]; if (!p.L || p.together === 'apart' || p.w[i] * s >= 3) return { lines: [p], line: p, beside: [p], at };
    const t = p.L[i], along = at[1 - t.x], ends = o => [o.s.Q[o.i][1 - o.x], o.s.Q[o.i + 1][1 - o.x]].sort((a, b) => a - b), S = this.shown.flatMap(q => q.together === 'apart' ? [] : q.L.filter(o => { if (o.x !== t.x) return false; const [a, b] = ends(o); return o === t || along >= a && along <= b; })).sort((a, b) => a.pos - b.pos), k = S.indexOf(t); let a = k, b = k; const beside = (o, q) => q.pos - o.pos < (o.w + q.w) * .6;
    while (a && beside(S[a - 1], S[a])) a--; while (b + 1 < S.length && beside(S[b], S[b + 1])) b++; const all = [...new Set(S.slice(a, b + 1).map(o => o.s))]; return { lines: all.length > FULL ? all : [p], line: p, beside: all, at };
  }
  /** of a lifted cable only this line, as onLine gives it */
  only(l) { const p = (this.map.large?.L || this.shown).find(p => p.a === l.from && p.b === l.to && p.link === l.link); if (p) this.lift({ lines: [p], line: p, beside: this.thread?.beside || [p], at: this.thread?.at }); }
  lift(thread) { this.hold = null; if (!thread && !this.thread) return; this.thread = thread; if (this.map.large) this.map.large.lifted = thread; this.stamp++; this.map.draw(true); }
}
