// The nesting map: one poster, boxes in boxes, drawn on one canvas. Zooming is distance and nothing else: at every distance the same things are drawn in the same places.
// Every box is as big as what is in it. The name of a box stands in a strip of its own, the larger the box, the larger its name, so the big regions can be read from afar; nothing lies over what is inside.
// The lines between the boxes lie on a sheet of their own over all this (strands.js).
// How the inside of a box lies is said by the box itself: n.lay = "down", "right" or "bag"; n.shape is a way of drawing from a library (door.js), n.draw.size lets it stand larger, with all that is in it.
import { readable } from './code.js';
import { pictured } from './picture.js';
import { facts, factsKey, loose, seenBy, paint } from './shapes.js';
import { drawn } from './door.js';
import { Strands } from './strands.js';
import { theirs } from './subs.js';
const FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', MONO = 'ui-monospace,Menlo,Consolas,monospace', INK = '#16161a';
const HUES = ['#1f5fbf', '#0b6b3a', '#a63a00', '#6b2fa0', '#8a5a10', '#0a6f86', '#a3195b', '#4a5a12', '#55555f', '#b3261e'];
const MARK = { add: '#0b6b3a', edit: '#c77700', remove: '#b3261e', move: '#6b2fa0', note: '#1f5fbf' };
const T = 13, ROW = 1.32, WIDE = 82, COL = WIDE * T * .602 + 18;      // a text on the poster: the size of its signs, its rows, how many signs side by side, a column

const LEGAL = /^(licen[cs]e|copying|unlicense|notice)([.-][\w.-]+)?$/i;      // everybody knows what stands in it
const NONE = new Set(), TURNED = 1.6, SIGN = 20;             // so much wider or higher, and the boxes are laid out anew. SIGN: the one size of letters that is ever asked for, see write()
export class NestingMap {
  constructor(canvas, on = {}) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.ruler = document.createElement('canvas').getContext('2d'); this.on = on; this.world = null; this.here = null; this.names = null; this.told = null; this.list = [];
    this.wide = new Map(); this.cut = new Map(); this.pins = new Map(); this.tints = new Map(); this.asked = false; this.fly = null; this.strands = new Strands(this);
    new ResizeObserver(() => this.size()).observe(canvas); this.hands(); this.size();
  }

  // ---- where things lie: each box has its place (X, Y, w, h) and the scale of what is in it (z) on the poster, once and for all
  show(world) { this.world = world; this.shots = []; this.honed = []; this.job = this.pic = this.base = null; this.sizes = null; this.here = null; this.names = null; this.across = false; this.strands.other(); this.pins = new Map(); this.told = null; this.ghosts = []; this.hue(world.root, null, 0); this.lay(); if (theirs(world.files).length) this.marks([]); this.whole(false); }
  // the same folder read anew: one stays where one was, on the same box at the same size, as long as that box is still there
  swap(world) {
    if (!this.world || this.untouched) { const h = this.here; this.show(world); this.here = h && world.nodes.find(n => n.path === h.path) || null; return; }
    let n = this.around(); const cam = this.fly ? this.fly.b : this.cam, by = new Map(world.nodes.map(x => [x.path, x])), here = this.here, names = this.names, across = this.across; while (n.up && !by.has(n.path)) n = n.up;
    const a = this.box(n, cam); this.show(world); this.fly = null; this.fly = null; const b = this.box(by.get(n.path) || world.root, { x: 0, y: 0, s: 1 }), s = Math.sqrt(a.w * a.h / (b.w * b.h));
    this.cam = { s, x: a.x + a.w / 2 - (b.x + b.w / 2) * s, y: a.y + a.h / 2 - (b.y + b.h / 2) * s }; this.untouched = false; this.here = here && by.get(here.path) || null; this.names = names; this.across = across; this.hold(); this.draw();
  }
  size() {
    const r = this.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3), old = this.W;
    this.W = r.width; this.H = r.height; this.d = d; this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d);
    this.job = this.free = null; if (!this.world || !this.W || !this.H) return;                    // free, too: a sheet of the old size would come up in every second picture
    const like = this.W / this.H, turned = !old || !this.like || Math.max(like / this.like, this.like / like) > TURNED; if (this.untouched && turned) { this.pic = this.base = null; this.lay(); }      // a sidebar moves no box; a phone that is turned does
    if (this.untouched || !old) this.whole(false); else this.draw(true); if (this.pic) this.paint();      // at once, or the empty canvas would be seen for a moment: the picture there is, until the new one is painted
  }
  *each(n = this.world.root) { yield n; for (const k of n.kids) yield* this.each(k); }
  hue(n, c, i) {
    n.ink = n.colour || c || HUES[i % HUES.length]; n.deep = n.up ? n.up.deep + 1 : 0;
    this.inks(n);
  }
  inks(n) { n.kids.forEach((k, j) => this.hue(k, k.colour ? null : n === this.world.root ? HUES[j % HUES.length] : n.ink, j)); }     // each region of the map has a colour of its own, and what lies in it inherits it
  lay() {
    this.asks = new Map(); this.lay_once(); const A = this.asks, w = this.world; if (!A.size || this.quiet) return;           // something in a drawn box is new: it stands as a plain box until its drawing is there
    this.fetch(A).then(() => { if (this.world === w && this.asks === A) this.stay(() => this.lay()); });
  }
  // ways of drawing answer a moment later; so all of them are asked before the map is shown for the first time, from the innermost box outwards
  async prepare(world) {
    if (!world.nodes.some(n => n.shape)) return; const q = Object.create(this); Object.assign(q, { world, sizes: null, quiet: true });
    for (let i = 0; i < 12; i++) { q.lay(); if (!q.asks.size) return; await this.fetch(q.asks); }
  }
  async fetch(asks) {
    const by = new Map(), F = this.figures ??= new Map(); for (const [key, a] of asks) { const L = by.get(a.shape.code) || []; L.push([key, a]); by.set(a.shape.code, L); }
    await Promise.all([...by].map(async ([code, L]) => { const R = await drawn(code, L.map(x => x[1].box)); L.forEach(([key, a], i) => { F.set(key, R[i]); if (R[i].bad) a.n.world.wrong.push([a.n.path, `is shown as a plain box, because the way of drawing "${a.shape.name}" ${R[i].bad}`]); }); })); if (F.size > 5000) for (const k of [...F.keys()].slice(0, F.size - 4000)) F.delete(k);
  }
  lay_once() { this.like = this.W / this.H; if (!this.quiet) this.strands.anew(); this.stands = new Map(); const r = this.world.root; this.big(r, this.W && this.H ? this.W / this.H : 1.4); this.put(r, 0, 0, 1); }
  shown(n) { return n.isPicture ??= !!n.file && n.file === n.path && n.dir === undefined && !n.concept && !!this.world.files.bytes && pictured(n.file, n.size); }
  text(n) {                                               // how many rows its text takes; a file is measured by its size, so that nothing moves when it is read
    if (n.file && n.dir === undefined && !n.concept || n.ghost && !n.texts?.length) return n.closed || n.file && !readable(n.file) ? 0 : Math.ceil((n.size || 0) / 30);
    if (n.rowsOf !== undefined) return n.rowsOf; let R = this.lines_of(n).length;           // counted once: what is read later is made to fit into the room kept for it
    if (n.concept && !n.got) { this.sizes ??= new Map(this.world.files.list.map(f => [f.path, f.size])); for (const f of new Set([n.file, ...(n.md || [])])) if (f && !/\.toml$/.test(f) && !n.kids.some(k => k.file === f) && !(n.texts || []).some(([t]) => f.endsWith(t))) R += Math.ceil((this.sizes.get(f) || 0) / 45); }
    return n.ghost ? R : n.rowsOf = R;
  }
  col(n) { const L = n.file && n.file === n.path && !n.concept ? null : this.lines_of(n); return (L?.length ? Math.min(WIDE, Math.max(26, L.wide)) : WIDE) * T * .602 + 18; }      // how wide a column of its text is: as its longest row
  // the size of a box: its strip, its text in columns, and the boxes inside it as they lie
  big(n, like = 1.3) {
    let R = this.text(n), z = 1; const col = this.col(n); const code = n.dir === undefined && !n.concept && n.kids.length; if (R > 1600) { z = Math.sqrt(1600 / R); }        // a very long text stands there whole, in smaller signs
    let A = null, K = n.kids.filter(k => !k.border), E = n.kids.filter(k => k.border); const held = n.held = new Set(); n.fig = n.front = null;       // the figure stands first, everything else below it
    if (n.shape?.code) { n.rows = undefined; for (const k of n.kids) this.big(k); const I = n.kids.filter(k => k.concept && !k.ghost), box = seenBy(n, I), key = n.shape.code + '\n' + JSON.stringify(box), f = this.figures?.get(key); if (!f) this.asks.set(key, { n, shape: n.shape, box }); else if (!f.bad) { A = f.w && f.h ? f : null; n.front = f.front; for (const p of f.inside) { const k = I[p.i]; held.add(k); k.rx = p.x; k.ry = p.y; k.w = p.w; k.h = p.h; if (p.head) k.head = { ...k.head, h: p.head.h, line: p.head.marks, m: k.more ? k.head.m : 0 }; } K = K.filter(k => !held.has(k)); } n.plain = !!f?.bad; }
    const own = code ? 0 : R, c = Math.max(1, Math.round(Math.sqrt(own * T * ROW * 1.25 / col)));
    const block = c => ({ w: (own < 7 && !K.length ? Math.max(300, col * .62) : c * col) * z, h: Math.ceil(own / c) * T * ROW * z + 10, z, c, rx: 0, ry: 0 });
    n.own = this.shown(n) ? { w: 300, h: 220, rx: 0, ry: 0 } : own ? block(c) : { w: 0, h: 0, rx: 0, ry: 0 }; n.inner = 1; let iw = n.own.w, ih = n.own.h;
    if (K.length) {
      if (!n.shape?.code) for (const k of K) this.big(k);
      if (!n.up && this.world.files.owner) { const most = Math.max(...K.map(k => k.w * k.h)); for (const k of K) { const f = Math.max(1, Math.sqrt(most / (k.w * k.h)) / 6); k.w *= f; k.h *= f; k.g *= f; } }      // how big a repository is nobody knows before it is opened: so each is large enough beside the largest that its name can be read
      if (!code && !n.shape?.code) {
        for (const k of K) if (!k.concept && k.file && k.file === k.path && LEGAL.test(k.name)) { k.w /= 3; k.h /= 3; k.g /= 3; k.legal = true; }      // a licence is long and says nothing about this project: it stands small, so that the project's own words are read first
        const most = Math.max(0, ...K.filter(k => !k.sub).map(k => k.w * k.h)); for (const k of K) if (k.sub) { const f = Math.max(1, Math.sqrt(most / (k.w * k.h)) / 3); k.w *= f; k.h *= f; k.g *= f; }      // a repository with little in it yet is still one of the large things here
      }
      const L = K.filter(k => !k.ghost), G = K.filter(k => k.ghost), flow = n.lay === 'down' || n.lay === 'right';
      if (flow || code) {
        const [kw, kh] = flow ? this.row(n, [...L, ...G]) : this.pack(n, [...L, ...G], like);
        if (code) { const a = Math.max(1, Math.round(Math.sqrt(R * T * ROW * 1.25 / col))), area = a * col * z * (Math.ceil(R / a) * T * ROW * z + 40) * 1.25; n.inner = Math.sqrt(area / (kw * kh)); }
        const top = own ? n.own.h + 14 : 0; for (const k of K) k.ry += top; iw = Math.max(iw, kw * n.inner); ih = top + kh * n.inner;
      } else {                                              // a bag: the largest first, its own text at the top left, and of several widths the one that leaves the least empty
        const S = L.map((k, i) => [k, i]).sort((a, b) => !!a[0].legal - !!b[0].legal || b[0].h - a[0].h || a[1] - b[1]).map(x => x[0]); let best = null;
        for (const o of own ? [...new Set([1, c, c + 1, Math.ceil(c / 2)])].map(block) : [null]) { const r = this.pack(n, [...(o ? [o] : []), ...S, ...G], like); if (!best || r[2] < best[0][2]) best = [r, o]; }
        if (best[1]) { n.own = best[1]; } [iw, ih] = this.pack(n, [...(best[1] ? [n.own] : []), ...S, ...G], like);
      }
    }
    if (E.length) {                                         // what lies in other repositories stands at the edge, in a row below everything else
      const g = n.gap ??= 12; let x = 0, y = ih ? ih + g * 2 : 0, row = 0; const most = Math.max(iw, 600); for (const k of E) { this.big(k); if (iw) { const f = Math.max(1, Math.sqrt(iw * ih / (k.w * k.h)) / 9); k.w *= f; k.h *= f; k.g = f; } if (x && x + k.w > most) { x = 0; y += row + g; row = 0; } k.rx = x; k.ry = y; x += k.w + g; row = Math.max(row, k.h); iw = Math.max(iw, x - g); } ih = y + row; K = [...K, ...E];
    }
    if (K.length > 1 && !code && !n.shape?.code) [iw, ih] = this.strands.widen(n, own ? [n.own, ...K] : K, iw, ih);
    const fk = factsKey(n), B = !n.concept ? null : n.facts?.key === fk ? n.facts.B : (n.facts = { key: fk, B: facts(this, n) }).B; if (A || B) n.fig = !B ? A : !A ? B : { w: Math.max(A.w, B.w), h: A.h + 12 + B.h, marks: [...A.marks, ...B.marks.map(q => ({ ...q, y: q.y + A.h + 12 }))] };
    n.more = ih > 0 || !!B; if (n.fig) { const f = n.fig, below = f.h + (ih ? 14 : 0); n.own.ry += below; for (const k of K) k.ry += below; iw = Math.max(iw, f.w); ih += below; }
    const size = n.g = n.concept || n.dir !== undefined ? Math.max(1, Math.min(9, +n.draw?.size || 1)) : 1;
    let w = Math.max(iw, n.kids.length ? 200 : 170), h = Math.max(ih, 6); if (n.concept) w = Math.max(w, Math.min(560, this.long(n.name, 15, true) * 1.08 + (n.front ? n.front.w * 1.2 : 0)), Math.min(860, this.long(String(n.says || '').slice(0, 400), T) / 3 * 1.15));      // the name and the sentence of a concept are never cut
    const m = Math.max(9, Math.sqrt(w * h) * .012) * (n.sub ? 3 : 1), says = n.says ? String(n.says).slice(0, 400) : '';
    // the name: as large as the box can bear, and never wider than it
    const px = Math.max(15, Math.min(Math.sqrt(w * h) * (n.kids.length ? .068 : .05), (w - 2 * m) * .94 / Math.max(1, this.long(n.name, 1, true) + (n.front ? n.front.w / T : 0)))), q = Math.max(T, px * .36), at = n.front ? n.front.w * px / T : 0, rows = n.rows ??= says ? Math.min(3, Math.ceil(this.long(says, q) / (w - 2 * m - at) * 1.08)) : n.concept || n.got || n.ghost ? 0 : 1;      // a file or folder that isn't read yet keeps a row free for its sentence
    n.head = { px, q, rows, h: px * 1.25 + rows * q * 1.3 + px * .22, m }; n.w = (w + 2 * m) * size; n.h = (h + n.head.h + 2 * m) * size;
    // a file keeps the size it had first: whatever is found in it later is made to fit, so no other box moves
    if (n.file && n.file === n.path && !n.concept) { if (!n.first) n.first = [n.w, n.h]; else if (n.kids.length) this.fit(n, ...n.first); else [n.w, n.h] = n.first; }
  }
  // one under the other, or one beside the other
  row(n, L) {
    const g = n.gap = this.gaps(L) * 2.4, d = n.lay === 'down'; let W = 0, H = 0;
    for (const k of L) if (d) { k.rx = 0; k.ry = H; H += k.h + g; W = Math.max(W, k.w); } else { k.ry = 0; k.rx = W; W += k.w + g; H = Math.max(H, k.h); }
    return d ? [W, H - g] : [W - g, H];
  }
  gaps(L) { return Math.max(12, Math.sqrt(L.reduce((s, k) => s + k.w * k.h, 0) / L.length) * (L.some(k => k.concept) ? .065 : .03)); }       // between concepts there is room for the lines that connect them
  // a bag: each where there is room, highest up and furthest left. Gives [width, height, how bad]
  pack(n, L, like) {
    const gap = n.gap = this.gaps(L), most = Math.max(...L.map(k => k.w)), area = L.reduce((s, k) => s + (k.w + gap) * (k.h + gap), 0), mid = Math.sqrt(area * like), tries = L.length > 700 ? [1.05] : L.length > 150 ? [.95, 1.1, 1.25] : [.6, .7, .8, .9, 1, 1.1, 1.2, 1.35, 1.5, 1.75]; let best = null; const seen = new Set();
    for (const f of tries) { const goal = Math.max(most, mid * f); if (seen.has(goal)) continue; seen.add(goal); const [w, h] = this.fill(L, goal, gap), r = w / h / like, bad = w * h * Math.max(r, 1 / r) ** .4; if (!best || bad < best[2]) best = [w, h, bad, goal]; }
    this.fill(L, best[3], gap); return best;
  }
  fill(L, goal, gap) {
    let W = 0, H = 0, S = [[0, 0, goal + gap]];            // the skyline: [from, how low, how wide]
    if (L.length > 700) { let x = 0, y = 0, row = 0; for (const k of L) { if (x && x + k.w > goal) { x = 0; y += row + gap; row = 0; } k.rx = x; k.ry = y; x += k.w + gap; row = Math.max(row, k.h); W = Math.max(W, x - gap); } return [W, y + row]; }
    for (const k of L) {
      const w = k.w + gap; let best = null;
      for (let i = 0; i < S.length; i++) { const x = S[i][0]; if (x + w > goal + gap + .01) break; let y = 0, left = w; for (let j = i; j < S.length && left > .01; j++) { y = Math.max(y, S[j][1]); left -= S[j][2]; } if (!best || y < best[1] - .01) best = [x, y]; }
      const [x, y] = best; k.rx = x; k.ry = y; W = Math.max(W, x + k.w); H = Math.max(H, y + k.h); const N = [];
      for (const [a, b, c] of S) { const e = a + c; if (e <= x + .01 || a >= x + w - .01) { N.push([a, b, c]); continue; } if (a < x) N.push([a, b, x - a]); if (e > x + w) N.push([x + w, b, e - x - w]); }
      N.push([x, y + k.h + gap, w]); N.sort((a, b) => a[0] - b[0]); S = []; for (const s of N) { const p = S[S.length - 1]; if (p && Math.abs(p[1] - s[1]) < .01) p[2] += s[2]; else S.push(s); }
    }
    return [W, H];
  }
  put(n, X, Y, z) {                                       // from sizes to places on the poster
    n.X = X; n.Y = Y; n.bw = n.w * z; n.bh = n.h * z; n.z = z *= n.g || 1; const { m, h } = n.head, x = X + m * z, y = Y + (h + m) * z;
    for (const k of n.kids) this.put(k, x + k.rx * n.inner * z, y + k.ry * n.inner * z, z * n.inner);
  }
  box(n, cam = this.cam) { return { x: cam.x + n.X * cam.s, y: cam.y + n.Y * cam.s, w: n.bw * cam.s, h: n.bh * cam.s }; }     // where a box is on the screen, whether it is in sight or not
  rootBox(cam = this.cam) { return this.box(this.world.root, cam); }
  all() { const r = this.world.root, s = Math.min((this.W - 16) / r.bw, (this.H - 16) / r.bh); return { s, x: (this.W - r.bw * s) / 2, y: Math.max(8, Math.min((this.H - r.bh * s) / 2, 60)) }; }

  // ---- going somewhere
  whole(soft = true) { if (!this.world) return; this.untouched = true; this.to(this.all(), soft); }
  go(n, soft = true) {
    const b = this.box(n, { x: 0, y: 0, s: 1 }), low = this.on.covered?.() || 0, up = 44, H = this.H - low - up, m = 12, s = Math.min((this.W - 2 * m) / b.w, (H - m) / b.h, 2.4 / n.z);
    this.untouched = !n.up; this.to(n.up ? { s, x: this.W / 2 - (b.x + b.w / 2) * s, y: up + (H - m) / 2 - (b.y + b.h / 2) * s } : this.all(), soft);
  }
  to(cam, soft) {
    if (!soft || !this.cam || matchMedia('(prefers-reduced-motion:reduce)').matches) { this.fly = null; this.cam = cam; this.draw(true); return; }
    this.fly = { a: { ...this.cam }, b: cam, t: performance.now() }; this.draw(true);
  }
  step(now) {
    const f = this.fly; if (!f) return; const t = Math.min(1, (now - f.t) / 420), e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, s = f.a.s * (f.b.s / f.a.s) ** e, k = Math.abs(f.b.s - f.a.s) < 1e-9 * f.a.s ? e : (s - f.a.s) / (f.b.s - f.a.s);
    // the point under the middle moves evenly while the scale grows evenly in steps of times, so nothing jumps
    const w = q => ({ x: (this.W / 2 - q.x) / q.s, y: (this.H / 2 - q.y) / q.s }), p = w(f.a), q = w(f.b), u = f.b.s > f.a.s ? 1 - (1 - e) * f.a.s / s : e * f.b.s / s, X = p.x + (q.x - p.x) * u, Y = p.y + (q.y - p.y) * u;
    this.cam = t >= 1 ? f.b : { s, x: this.W / 2 - X * s, y: this.H / 2 - Y * s }; if (t >= 1) this.fly = null; else this.draw(true);
  }
  zoom(f, x = this.W / 2, y = this.H / 2) { if (!this.world) return; const s = Math.max(this.all().s * .5, Math.min(60, this.cam.s * f)); f = s / this.cam.s; this.untouched = false; this.fly = null; this.cam = { s, x: x - (x - this.cam.x) * f, y: y - (y - this.cam.y) * f }; this.draw(true); }
  pan(dx, dy) { if (!this.world) return; this.untouched = false; this.fly = null; this.cam.x += dx; this.cam.y += dy; this.hold(); this.draw(true); }
  hold() { const r = this.rootBox(), k = 60; this.cam.x = Math.min(this.W - k, Math.max(k - r.w, this.cam.x)); this.cam.y = Math.min(this.H - k, Math.max(k - r.h, this.cam.y)); }

  // the poster is laid out anew: what stood in the middle stays in the middle, at the same size
  stay(change) {
    if (!this.cam || this.untouched) { change(); this.whole(false); return; }
    const n = this.around(), a = this.box(n), s = this.cam.s; this.fly = null; change(); this.cam = { s, x: a.x - n.X * s, y: a.y - n.Y * s }; this.hold(); this.draw();
  }

  // ---- what the page asks for
  select(n) { this.here = n; this.strands.other(); this.draw(true); }
  /** names: the sorts to be shown, or null. across: of these only what crosses the border of a repository; without names every sort that stands in the files */
  lines(names, { across = false } = {}) { this.names = names && new Set(names); this.across = !!across; this.strands.other(); this.draw(true); }
  // the answers to a question: Map node → {yes, text}. What lies around an answer stays bright, too, or one wouldn't see where it is
  answers(on) { this.told = on; this.path = on && new Set(); for (let n of on ? on.keys() : []) for (; n; n = n.up) this.path.add(n); this.draw(); }
  changed(n) { this.strands.pairs = null; if (n) { this.strands.changed(n); this.stands.clear(); n.cut = null; this.inks(n); if (n.kids.length && n.dir === undefined && !n.concept && n.w) { const { w, h } = n; this.big(n); if (!n.first) this.fit(n, w, h); this.put(n, n.X, n.Y, n.z); } } this.draw(); }
  // a file that was read keeps its place and size; what was found in it is made to fit there
  fit(n, w, h) { const { m, h: top } = n.head, W = w - 2 * m, H = h - top - 2 * m, kw = Math.max(...n.kids.map(k => k.rx + k.w)), kh = Math.max(...n.kids.map(k => k.ry + k.h)); n.inner = Math.min(W / kw, H / kh); n.w = w; n.h = h; }
  // proposed changes: what is new or moved gets a box of its own where it would lie; nothing else moves away from its place except its neighbours
  // What is not committed in a repository inside is marked the same way, but belongs to that one: a tap on its new box leads to the repository, which lists it
  marks(list) {
    for (const g of this.ghosts || []) g.up.kids = g.up.kids.filter(k => k !== g);
    this.ghosts = []; this.strands.other(); this.list = list; this.pins = new Map(); const at = new Map(); for (const n of this.each()) at.set(n.path, n);
    for (const p of [...list, ...theirs(this.world.files)]) {
      let q = p.path; while (q && !at.has(q)) q = q.split('/').slice(0, -1).join('/');        // a change in a file that is no box of its own shows on the box around it
      const n = at.get(q) || this.world.root; if (p.do !== 'add') this.pins.set(n, this.pins.get(n) === 'edit' ? 'edit' : p.do === 'edit' || q === p.path ? p.do : 'edit');
      const to = p.do === 'add' ? p.path : p.do === 'move' ? p.to : null; if (!to) continue;
      let dir = to.split('/').slice(0, -1).join('/'); while (dir && !at.has(dir)) dir = dir.split('/').slice(0, -1).join('/');
      const up = at.get(dir) || this.world.root, g = { path: to, name: to.split('/').pop(), kind: p.do === 'add' ? 'proposed' : 'moved here', says: '', data: {}, texts: p.after ? [[to, p.after]] : [], size: p.after?.length || 0, dir: undefined, kids: [], up, links: [], ink: MARK[p.do], deep: up.deep + 1, ghost: true, from: p.do === 'move' ? n : null, home: p.repo && at.get(p.repo) };
      up.kids = [...up.kids, g]; this.ghosts.push(g); this.pins.set(g, p.do); at.set(to, g);
    }
    this.stay(() => this.lay());
  }

  // ---- drawing
  // moved: only the place we look from is another one, what is drawn stays the same
  draw(moved = false) { if (!moved) this.stamp = (this.stamp || 0) + 1; if (this.asked) return; this.asked = true; requestAnimationFrame(t => { this.asked = false; if (this.world && this.W) { this.step(t); this.paint(); } }); }
  // A picture of what is in sight is painted beside the screen, a few milliseconds in each frame. What is done in one go is shown at once. A big map takes several frames:
  // until its picture is ready the last one is moved and enlarged along with the hand, over the picture of the whole, so no map is too big to be moved
  paint() {
    const same = p => p && p.stamp === this.stamp && p.w === this.W && p.h === this.H && p.cam.s === this.cam.s && p.cam.x === this.cam.x && p.cam.y === this.cam.y;
    if (!this.job && !same(this.pic)) this.job = this.begin();
    if (this.job && this.go_on(this.job, this.pic ? 8 : 1e9)) { const p = this.job, r = this.rootBox(p.cam); this.job = null; this.free = this.pic?.c.width === p.c.width && this.pic.c.height === p.c.height ? this.pic.c : null; this.pic = p; if (r.x >= -1 && r.y >= -1 && r.x + r.w <= this.W + 1 && r.y + r.h <= this.H + 1 && this.base?.stamp !== p.stamp) { const c = this.base?.c.width === p.c.width && this.base.c.height === p.c.height ? this.base.c : this.sheet(); c.getContext('2d').drawImage(p.c, 0, 0); this.base = { c, cam: p.cam, stamp: p.stamp, w: p.w, h: p.h }; } this.ask(p.want); }
    const g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalAlpha = 1; g.fillStyle = '#dfe3ea'; g.fillRect(0, 0, this.W, this.H);
    const at = p => { const s = this.cam.s / p.cam.s; return { x: this.cam.x - p.cam.x * s, y: this.cam.y - p.cam.y * s, w: p.w * s, h: p.h * s }; }, show = (p, q) => g.drawImage(p.c, q.x, q.y, q.w, q.h), q = at(this.pic);
    if (same(this.pic)) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.pic.c, 0, 0); g.setTransform(this.d, 0, 0, this.d, 0, 0); }
    else { if (this.base && this.base.cam !== this.pic.cam && (q.x > 0 || q.y > 0 || q.x + q.w < this.W || q.y + q.h < this.H)) show(this.base, at(this.base)); show(this.pic, q); this.draw(true); }
    this.strands.paint(g); this.rings(); this.strands.label(g); this.on.moved?.(this.around());
  }
  sheet() { const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height; return c; }
  begin() { const c = this.free || this.sheet(), g = c.getContext('2d'); this.free = null; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalAlpha = 1; g.setLineDash([]); g.fillStyle = '#dfe3ea'; g.fillRect(0, 0, this.W, this.H); return { c, g, w: this.W, h: this.H, cam: { ...this.cam }, stamp: this.stamp, seen: [], want: [], todo: [[this.world.root, 1]] }; }
  // paints on for so many milliseconds; true when all is there
  go_on(j, ms) {
    const { g, cam } = this, end = performance.now() + ms; let n = 0; this.g = j.g; this.cam = j.cam; this.seen = j.seen; this.want = j.want;
    try { while (j.todo.length) { if (++n % 32 === 0 && performance.now() > end) return false; const [x, veil, said] = j.todo.pop(); if (said) { this.g.globalAlpha = veil; this.answer(said, this.box(x)); } else this.one(x, this.box(x), veil, j.todo); } return true; }
    finally { this.g = g; this.cam = cam; }
  }
  // at most 200 pictures are kept, so a phone can bear them: what is out of sight goes first, and when all of them are in sight no more are fetched
  ask(want) {
    const S = this.shots ??= [], out = S.length > 200 ? S.filter(n => n.drawn !== this.pic).slice(0, S.length - 200) : [];
    for (const n of out) { n.picture = n.sharp = null; n.shot = n.sent = n.got = false; n.loading = null; } if (out.length) { this.shots = S.filter(n => n.shot); this.honed = this.honed.filter(n => n.sharp); }
    if (this.shots.length >= 200 && this.shots.every(n => n.drawn === this.pic)) want = want.filter(n => !this.shown(n));
    if (!want.length) return; const L = want.slice(0, 6); clearTimeout(this.later); this.later = setTimeout(() => { for (const n of L) if (n.picture) this.hone(n); else if (!n.sent) { n.sent = true; Promise.resolve(n.load()).then(() => { n.got = true; this.changed(n); }, () => { n.failed = true; this.draw(); }); } }, 120); }
  // a drawing that stands large on the screen is drawn again, sharp enough to read; such ones are dear, so only a few are kept: those in sight, and then the latest
  hone(n) {
    const p = n.picture, f = p.sharp, S = this.honed; if (!f || n.sharp) return; const size = () => S.reduce((s, n) => s + n.sharp.width * n.sharp.height, 0);
    while (size() > 2.4e7) { const i = S.findIndex(n => n.drawn !== this.pic); if (i < 0) return; const [o] = S.splice(i, 1); o.picture.sharp = o.again; o.sharp = null; }
    const w = this.world; p.sharp = null; n.again = f; f().then(c => { if (n.picture === p && this.world === w) { n.sharp = c; this.honed.push(n); this.changed(n); } }, () => { });
  }
  tint(c, k) { const id = c + k; let v = this.tints.get(id); if (!v) { const n = parseInt(c.slice(1), 16), m = v => Math.round(v + (255 - v) * k); this.tints.set(id, v = `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`); } return v; }
  colour(c) { return /^#[0-9a-f]{6}$/i.test(c) ? c : '#55555f'; }
  one(n, r, veil, todo) {
    if (r.x > this.W || r.y > this.H || r.x + r.w < 0 || r.y + r.h < 0) return;
    const g = this.g, ink = this.colour(n.ink), least = Math.min(r.w, r.h), pin = this.pins.get(n), said = this.told?.get(n), s = this.cam.s * n.z; if (this.told && !this.path.has(n) && !this.under_answer(n)) veil = Math.min(veil, .16);
    g.globalAlpha = veil; this.seen.push([n, r]);
    if (least < 2.5) { g.fillStyle = pin ? MARK[pin] : this.tint(ink, .55); g.fillRect(r.x, r.y, r.w, r.h); return; }                  // smaller than a grain: only its colour is left of it
    const x = Math.max(r.x, -20), y = Math.max(r.y, -20), w = Math.min(r.x + r.w, this.W + 20) - x, h = Math.min(r.y + r.h, this.H + 20) - y, R = Math.min(9, least * .05), line = Math.max(.4, Math.min(2.2, least * .012));
    g.beginPath(); if (R > 1.5 && g.roundRect) g.roundRect(x, y, w, h, R); else g.rect(x, y, w, h);
    if (n.sub) this.border(x, y, w, h, R, Math.max(1.3, Math.min(10, n.head.m * s * .3)), pin ? MARK[pin] : INK);
    g.fillStyle = this.tint(ink, n.kids.length ? (n.deep % 2 ? .84 : .91) : .965); g.fill(); g.lineWidth = pin ? Math.max(3, line) : line; g.strokeStyle = pin ? MARK[pin] : this.tint(ink, .2); if (n.ghost || n.border !== undefined || pin === 'remove') g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]);
    if (n.sub && !n.head.line) this.strip(n, x, y, w, h, R, r, s, pin ? MARK[pin] : INK); this.name(n, r, s, n.sub && !n.head.line ? '#ffffff' : ink); if (n.fig) { const X = r.x + n.head.m * s, Y = r.y + (n.head.h + n.head.m) * s; this.within(r.x, r.y, r.w, r.h, () => paint(this, n.fig.marks, X, Y, s, ink)); }
     if (n.own.h || !n.fig && n.dir === undefined && !n.kids.length) this.words(n, r, s, ink);
    if (n.kids.length > 1 && (n.lay === 'down' || n.lay === 'right')) this.way(n, s, ink);
    if (said) todo.push([n, veil, said]); for (let i = n.kids.length - 1; i >= 0; i--) todo.push([n.kids[i], veil]);      // the last one laid down is taken first
  }
  /** another repository: a dark frame, and a white one inside it, like a piece of its own laid on the map. They lie in its margin, which is wider for that, so they cover nothing and move nothing. Leaves the way for what lies within */
  border(x, y, w, h, R, b, ink) {
    const g = this.g, way = i => { g.beginPath(); if (R > 1.5 && g.roundRect) g.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, Math.max(0, R - i)); else g.rect(x + i, y + i, w - 2 * i, h - 2 * i); };
    if (Math.min(w, h) < 8 * b) b = Math.min(w, h) / 8; way(0); g.fillStyle = ink; g.fill(); way(b); g.fillStyle = '#fff'; g.fill(); way(2 * b);
  }
  /** and its name stands white on a dark strip, as nothing else on the map does: that is seen even where the frame is as thin as a line and no name can be read */
  strip(n, x, y, w, h, R, r, s, ink) { const g = this.g, low = Math.min(y + h, r.y + (n.head.m * .8 + n.head.h) * s); if (low <= y) return; const i = Math.min(w, h) < 24 ? 0 : Math.max(1.3, R * .3, Math.min(10, n.head.m * s * .3)); g.fillStyle = ink; g.fillRect(x + i, y + i, w - 2 * i, Math.max(1.5, low - y - i)); }
  /** marks that come from a library are cut off at the edge of what is theirs, whatever numbers they carry */
  within(x, y, w, h, f) { const g = this.g; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); try { f(); } finally { g.restore(); } }
  // the strip with the name, the kind and the sentence: part of the poster like everything else
  name(n, r, s, ink) {
    if (n.head.line) { this.within(r.x, r.y, r.w, n.head.h * s, () => paint(this, n.head.line, r.x, r.y, s, ink)); return; }
    const g = this.g, { px, q, rows, m } = n.head, p = px * s, at = n.front ? n.front.w * p / T : 0, l = r.x + m * s + at, w = r.w - 2 * m * s - at; if (p < 1.2 || r.y + n.head.h * s < 0) return; let y = r.y + (m * .7 + px * .62) * s, a = this.long(n.name, p, true);
    if (at) this.within(r.x, r.y, m * s + at, n.head.h * s, () => paint(this, n.front.marks, r.x + m * s, y - p * .5, p / T, ink));
    if (p < 3) { g.fillStyle = this.tint(ink, .25); g.fillRect(l, y - p * .25, Math.min(a, w), p * .5); return; }
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = ink; this.write(a > w * 1.01 ? this.short(n.name, p, w, true) : n.name, l, y, p, true);
    const k = Math.max(9, px * .4) * s, word = String(n.kind || '').replace(/[_-]/g, ' '), kind = [['folder', 'file', 'thing'].includes(word) ? '' : word, n.sub && 'repository'].filter(Boolean).join(' · '); if (k > 3 && kind && a + this.long(kind, k) + k * 1.4 < w) { g.fillStyle = n.sub ? '#d5d5de' : '#4a4a55'; this.write(kind, l + a + k, y + p * .12, k); }
    if (rows) { const f = q * s; y += (px * .55 + q * .75) * s; if (f < 3) { g.fillStyle = n.sub ? '#9a9aa6' : this.tint(ink, .5); for (let i = 0; i < rows; i++) g.fillRect(l, y - f * .25 + i * f * 1.3, w * (i === rows - 1 ? .7 : .97), f * .5); return; } g.fillStyle = n.sub ? '#fff' : INK; const L = n.said?.k === n.says + rows ? n.said.L : (n.said = { k: n.says + rows, L: this.wrap(String(n.says).slice(0, 400), q, n.w / (n.g || 1) - 2 * m - at / s, rows) }).L; L.forEach((x, i) => this.write(x, l, y + i * f * 1.3, f)); }
  }
  // its text, whole, in columns; from afar the rows are only strokes, as on a real poster
  words(n, r, s, ink) {
    const g = this.g, { m, h: top } = n.head, x = r.x + (m + n.own.rx) * s, y = r.y + (top + m + n.own.ry) * s, part = n.kids.length || n.fig, W = (part ? n.own.w : n.w / (n.g || 1) - 2 * m) * s, H = (part ? n.own.h : n.h / (n.g || 1) - top - 2 * m) * s; if (y > this.H || y + H < 0 || x > this.W || x + W < 0 || H < 2) return;
    if (n.picture) { n.drawn = this.job; if (!n.shot) { n.shot = true; (this.shots ??= []).push(n); } const p = n.sharp || n.picture, k = Math.min(W / p.width, H / p.height), a = p.width * k, b = p.height * k; if (p.sharp && a * this.d > p.width * 1.2) this.want.push(n); g.fillStyle = '#fff'; g.fillRect(x + (W - a) / 2, y + (H - b) / 2, a, b); g.imageSmoothingQuality = 'high'; g.drawImage(p, x + (W - a) / 2, y + (H - b) / 2, a, b); return; }
    const L = this.lines_of(n); if (!L.length) { if (n.load && !n.got && !n.sent && r.w > 60) this.want.push(n); if (n.own.h) { g.fillStyle = this.tint(ink, .9); g.fillRect(x, y, W, H); } return; }
    if (H < 14) { g.fillStyle = this.tint(ink, .78); g.fillRect(x, y, W, H); return; }
    const per = Math.max(26, Math.min(WIDE, L.wide)) * .602 + 18 / T; let f = 0, c = 1; for (let k = 1; k < 90; k++) { const a = Math.min(W / k / per, H / Math.ceil(L.length / k) / ROW); if (k === 1 || a > f * 1.12 && Math.ceil(L.length / k) > 5) { f = a; c = k; } else if (a < f * .7) break; }
    f = Math.min(f, T * s * 1.5); const rows = Math.max(1, Math.floor(H / (f * ROW) + .01)), cw = f * per; c = Math.ceil(L.length / rows);
    if (f * ROW < .9) { g.fillStyle = this.tint(ink, .72); for (let j = 0; j < c; j++) g.fillRect(x + j * cw, y, cw * .72, Math.min(rows, L.length - j * rows) * f * ROW); return; }
    g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = f < 3.2 ? this.tint(ink, .5) : INK;
    for (let j = 0; j < c; j++) { const X = x + j * cw; if (X > this.W || X + cw < 0) continue; const from = Math.max(0, Math.floor(-y / (f * ROW))), to = Math.min(rows, Math.ceil((this.H - y) / (f * ROW))); for (let i = from; i < to; i++) { const t = L[j * rows + i]; if (!t) continue; const Y = y + i * f * ROW; if (f < 3.2) { const a = t.length - t.trimStart().length; g.fillRect(X + a * f * .6, Y + f * .3, (t.length - a) * f * .6, Math.max(.45, f * .5)); } else this.write(t, X, Y, f, false, true); } }
  }
  // small arrows between the boxes of a row or a column: it is read in this direction
  way(n, s, ink) {
    const g = this.g, d = n.lay === 'down', K = n.kids.filter(k => !n.held?.has(k) && k.border === undefined).sort((a, b) => d ? a.Y - b.Y : a.X - b.X), a = n.gap * n.inner * s * .3; if (a < 1) return; g.fillStyle = this.tint(ink, .1);
    for (let i = 1; i < K.length; i++) { const p = this.box(K[i - 1]), q = this.box(K[i]), x = d ? p.x + Math.min(p.w, q.w) / 2 : (p.x + p.w + q.x) / 2, y = d ? (p.y + p.h + q.y) / 2 : p.y + Math.min(p.h, q.h) / 2; g.beginPath(); if (d) { g.moveTo(x - a, y - a * .7); g.lineTo(x + a, y - a * .7); g.lineTo(x, y + a * .8); } else { g.moveTo(x - a * .7, y - a); g.lineTo(x - a * .7, y + a); g.lineTo(x + a * .8, y); } g.fill(); }
  }
  under_answer(n) { for (; n; n = n.up) if (this.told.has(n)) return true; return false; }
  // the answer as a stripe at the lower edge of its box
  answer(a, r) {
    const g = this.g, px = Math.max(9, Math.min(15, r.h * .1)), w = r.w - 8, c = a.yes ? '#0b6b3a' : '#b3261e', L = a.text && r.w > 60 && r.h > 34 ? this.wrap(a.text, px, w - 10, Math.max(1, Math.min(6, Math.floor(r.h * .42 / (px * 1.25)))), true) : [], h = L.length ? L.length * px * 1.25 + 7 : Math.max(3, Math.min(8, r.h * .12));
    g.fillStyle = c; g.fillRect(r.x + 2, r.y + r.h - h - 2, r.w - 4, h); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; L.forEach((l, i) => this.write(l, r.x + 9, r.y + r.h - h + 2 + px * (.62 + i * 1.25), px, true));
  }
  /** all writing goes through here. A size of letters that was not used before costs WebKit 12 to 15 ms, and each distance has sizes of its own: so there is one size, and the canvas makes it larger or smaller */
  write(t, x, y, px, bold, mono, g = this.g) { const d = this.d, k = d * px / SIGN; g.font = this.font(SIGN, bold, mono); g.setTransform(k, 0, 0, k, d * x, d * y); g.fillText(t, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); }
  font(px, bold, mono) { return `${bold ? '700 ' : ''}${px}px ${mono ? MONO : FONT}`; }
  long(s, px, bold) { const k = (bold ? 'b' : 'n') + s; let v = this.wide.get(k); if (v === undefined) { this.ruler.font = this.font(SIGN, bold); v = this.ruler.measureText(s).width / SIGN; if (this.wide.size > 40000) this.wide.clear(); this.wide.set(k, v); } return v * px; }
  short(s, px, w, bold) { if (this.long(s, px, bold) <= w) return s; let a = 0, b = s.length; while (a < b) { const m = a + b + 1 >> 1; if (this.long(s.slice(0, m) + '…', px, bold) <= w) a = m; else b = m - 1; } return a > 1 ? s.slice(0, a).trimEnd() + '…' : ''; }
  wrap(s, px, w, most, bold) {
    const out = []; let line = '';
    for (const word of s.split(/\s+/)) { const t = line ? line + ' ' + word : word; if (this.long(t, px, bold) <= w || !line) { line = t; continue; } out.push(line); line = word; if (out.length === most) break; }
    if (out.length < most) out.push(line); else out[most - 1] = this.short(out[most - 1] + ' ' + line + ' …', px, w, bold);
    return out.map(l => this.short(l, px, w, bold));
  }
  said_by(n) {                                            // everything a box says beyond its name and its sentence: what its fields hold, and its texts
    if (!n.concept) return n.dir !== undefined ? [] : n.texts || [];
    const tell = (v, d = '') => Array.isArray(v) ? v.every(x => typeof x !== 'object') ? v.join(' · ') : v.map(x => '\n' + d + '  – ' + tell(x, d + '  ')).join('') : v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k.replace(/_/g, ' ')}: ${tell(x, d + '  ')}`).join(', ') : String(v);
    const F = loose(n).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${tell(v)}`).join('\n');      // the short ones stand as facts above it
    return [...(F ? [['', F]] : []), ...(n.texts || []).filter(([f]) => !/\.toml$/.test(f) && !n.kids.some(k => k.file && k.dir === undefined && k.name === f))];
  }
  lines_of(n) {                                           // its text, cut into lines of eighty signs
    const all = this.said_by(n), k = all.length + ':' + all.reduce((s, x) => s + x[1].length, 0); if (n.cut?.k === k) return n.cut.L; const L = [];
    for (const [f, t] of all) { if (all.length > 1 && f) L.push('── ' + f); for (let s of t.replace(/\t/g, '  ').split('\n')) { do { let c = s.length > WIDE ? s.lastIndexOf(' ', WIDE) : s.length; if (c < 40) c = Math.min(WIDE, s.length); L.push(s.slice(0, c)); s = s.slice(c).trimStart(); } while (s && L.length < 20000); if (L.length >= 20000) break; } }
    while (L.length && !L[L.length - 1].trim()) L.pop(); L.wide = L.reduce((m, l) => Math.max(m, l.length), 0); n.cut = { k, L }; return L;
  }

  // ---- what the lines need to know (strands.js)
  gutter(n) { const m = n.head.m * n.z; return n.gap ? Math.min(n.gap * n.inner * n.z, 2 * m) : 2 * m; }
  walls(n) { let L = this.stands.get(n); if (!L) this.stands.set(n, L = this.standing(n)); return L; }
  standing(n) {                                            // what stands in a box: its name and sentence, its figure, its own text, and the boxes inside it
    const s = n.z, { m, h } = n.head, x = n.X + m * s, y = n.Y + (h + m) * s, L = [[n.X, n.Y, n.X + n.bw, n.Y + h * s]];
    if (n.fig && !n.held?.size) L.push([x, y, x + n.fig.w * s, y + n.fig.h * s]); if (n.own.h) L.push([x + n.own.rx * s, y + n.own.ry * s, x + (n.own.rx + n.own.w) * s, y + (n.own.ry + n.own.h) * s]);
    for (const k of n.kids) L.push([k.X, k.Y, k.X + k.bw, k.Y + k.bh]); return L;
  }
  rings() { if (!this.here) return; const r = this.box(this.here), g = this.g; g.globalAlpha = 1; for (const [c, w] of [['#16161a', 7], ['#ffc83d', 4]]) { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); } }
  around() { let n = this.world.root; for (; ;) { const k = n.kids.find(k => { const r = this.box(k); return r.x <= this.W * .3 && r.y <= this.H * .3 && r.x + r.w >= this.W * .7 && r.y + r.h >= this.H * .7; }); if (!k) return n; n = k; } }
  // a mark can stand for something that lies elsewhere: a tap on it means that one
  /** the links of n that its own drawing shows already, as the steps in swimlanes: no line is drawn over them unless one asks for that sort */
  told_by(n) { if (!n.fig || !n.shape || n.plain) return NONE; const L = n.links.filter(l => !l.found); return new Set(n.fig.marks.filter(q => q.to !== undefined).map(q => L[q.to])); }
  leads(n, x, y, r) { if (!n.fig || !n.shape || n.plain) return null; const s = r.w / n.bw * n.z, X = (x - r.x) / s - n.head.m, Y = (y - r.y) / s - n.head.h - n.head.m, q = n.fig.marks.find(q => q.to !== undefined && X >= q.x && X <= q.x + q.w && Y >= q.y && Y <= q.y + q.h); return q ? n.links.filter(l => !l.found)[q.to]?.to || null : null; }
  /** the box at this place of the screen. itself: also where its drawing leads to another one */
  under(x, y, itself) { const p = this.pic; if (!p) return null; const e = this.cam.s / p.cam.s, S = p.seen; x = (x - this.cam.x) / e + p.cam.x; y = (y - this.cam.y) / e + p.cam.y; for (let i = S.length - 1; i >= 0; i--) { const [n, r] = S[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && (Math.min(r.w, r.h) * e >= 24 || !n.up)) return !itself && this.leads(n, x, y, r) || n; } return null; }

  // ---- hands: one finger moves, two enlarge, a tap chooses, a second tap on the same box goes to it
  hands() {
    const c = this.c, F = new Map(), at = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }; let way = 0, last = null, v = null; c.style.touchAction = 'none';
    c.addEventListener('pointerdown', e => { if (e.button) return; try { c.setPointerCapture(e.pointerId); } catch { /* that finger is gone already */ } F.set(e.pointerId, at(e)); this.glide = 0; if (F.size === 1) { way = 0; v = { x: 0, y: 0, t: e.timeStamp }; } else way = 99; });
    c.addEventListener('pointermove', e => {
      const a = F.get(e.pointerId); if (!a || !this.world) return; const b = at(e), dx = b.x - a.x, dy = b.y - a.y;
      if (F.size === 1) { way += Math.hypot(dx, dy); if (way < 6) return; F.set(e.pointerId, b); const dt = Math.max(1, e.timeStamp - v.t); v = { x: .7 * dx / dt + .3 * v.x, y: .7 * dy / dt + .3 * v.y, t: e.timeStamp }; this.pan(dx, dy); return; }
      const o = [...F].find(([i]) => i !== e.pointerId)[1], d = Math.hypot(a.x - o.x, a.y - o.y), n = Math.hypot(b.x - o.x, b.y - o.y); F.set(e.pointerId, b); if (d > 5) this.zoom(n / d, (b.x + o.x) / 2, (b.y + o.y) / 2); this.pan(dx / 2, dy / 2);
    });
    const up = e => {
      const a = F.get(e.pointerId); F.delete(e.pointerId); if (!a || F.size || !this.world) return;
      if (way >= 6) { if (way < 99 && e.type === 'pointerup' && e.timeStamp - v.t < 60 && Math.hypot(v.x, v.y) > .25) this.slide(v.x, v.y); return; }
      if (e.type !== 'pointerup') return; const t = this.strands.near(a.x, a.y, e.pointerType === 'mouse' ? 6 : 12, this.under(a.x, a.y, true)); this.strands.lift(t);
      if (t) { clearTimeout(this.telling); last = null; const L = t.lines.map(p => ({ from: p.a, to: p.b, link: p.link })); this.on.onLine?.(L[0], L); return; } const n = this.under(a.x, a.y); if (!n) { this.select(null); this.on.onSelect?.(null); return; }
      // what the page shows for a box waits a moment: it could move or cover the box before the second tap of a double tap
      const again = last && last.n === n && e.timeStamp - last.t < 450; last = { n, t: e.timeStamp }; clearTimeout(this.telling); if (n.home) { this.select(n.home); this.on.onSelect?.(n.home); return; } this.select(n); if (again) { last = null; this.go(n); this.on.onOpen?.(n); return; } this.telling = setTimeout(() => { if (this.here === n) this.on.onSelect?.(n); }, 280);
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { if (!this.world) return; e.preventDefault(); const a = at(e), k = e.deltaMode === 1 ? 30 : e.deltaMode ? 400 : 1; if (e.shiftKey) { this.pan(-(e.deltaX || e.deltaY) * k, 0); return; } this.zoom(Math.exp(-Math.max(-240, Math.min(240, e.deltaY * k)) * (e.ctrlKey ? .01 : .0022)), a.x, a.y); }, { passive: false });
    let pinch = 1;                                          // two fingers on the trackpad of a Mac: Safari tells it in events of its own
    c.addEventListener('gesturestart', e => { e.preventDefault(); pinch = e.scale; }); c.addEventListener('gesturechange', e => { e.preventDefault(); if (this.world && !F.size && e.scale > 0) { const a = at(e); this.zoom(e.scale / pinch, a.x, a.y); } pinch = e.scale; });
    c.tabIndex = 0; c.addEventListener('keydown', e => { const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k) this.pan(...k); else if (e.key === '+' || e.key === '=') this.zoom(1.4); else if (e.key === '-') this.zoom(1 / 1.4); else if (e.key === '0') this.whole(); else if (e.key === 'Enter' && this.here) this.go(this.here); else if (e.key === 'Escape' || e.key === 'Backspace') { const u = (this.here || this.around()).up || this.world.root; this.select(u); this.on.onSelect?.(u); this.go(u); } else return; e.preventDefault(); });
  }
  slide(vx, vy) { const id = this.glide = Math.random(); let t = performance.now(); const f = n => { if (this.glide !== id) return; const dt = Math.min(40, n - t); t = n; vx *= .95 ** (dt / 16); vy *= .95 ** (dt / 16); this.pan(vx * dt, vy * dt); if (Math.hypot(vx, vy) > .02) requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
