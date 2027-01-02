// The nesting map: one poster, boxes in boxes, drawn on one canvas. Zooming is distance and nothing else: at every distance the same things are drawn in the same places.
// Every box is as big as what is in it. The name of a box stands in a strip of its own, the larger the box, the larger its name, so the big regions can be read from afar; nothing lies over what is inside.
// The lines between the boxes lie on a sheet of their own over all this (strands.js).
// How the inside of a box lies is said by the box itself: n.lay = "down", "right" or "bag"; n.shape is a way of drawing from a library (door.js), n.draw.size lets it stand larger, with all that is in it.
import { readable } from './code.js';
import { pictured } from './picture.js';
import { facts, factsKey, loose, seenBy, paint } from './shapes.js';
import { drawn } from './door.js';
import { Large } from './large.js';
import { ODD, Strands } from './strands.js';
import { theirs } from './subs.js';
const FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', MONO = 'ui-monospace,Menlo,Consolas,monospace', INK = '#16161a';
const HUES = ['#1f5fbf', '#0b6b3a', '#a63a00', '#6b2fa0', '#8a5a10', '#0a6f86', '#a3195b', '#4a5a12', '#55555f', '#b3261e'];
const MARK = { add: '#0b6b3a', edit: '#c77700', remove: '#b3261e', move: '#6b2fa0', note: '#1f5fbf' };
const READ = 12;      // a name that stands smaller than this on a phone can't be read
const T = 13, ROW = 1.32, WIDE = 82, COL = WIDE * T * .602 + 18;      // a text on the poster: the size of its signs, its rows, how many signs side by side, a column

const KEPT = ['first', 'rowsOf', 'rows', 'colOf', 'least'];      // what the size of a box was measured by
const SOON = 400;                                          // ms: so often at most the poster is painted anew while files are read
const LONG = 4;                                           // so many times as long as wide, and a row is folded
const EVEN = .13;                                          // how much the sizes of neighbours are evened out: 0 not at all, .5 all alike
const LEGAL = /^(licen[cs]e|copying|unlicense|notice)([.-][\w.-]+)?$/i;      // everybody knows what stands in it
/** how wide the window is for its height: the panels beside the map take their part of it, and must not move a box */
const shape = m => globalThis.innerWidth > 0 && globalThis.innerHeight > 0 ? innerWidth / innerHeight : m.W / m.H;
const SIGNS = 8, WEB = '#1f5fbf';                         // so many small signs at the lower edge of a box
const NONE = new Set(), TURNED = 1.6, SIGN = 20;             // so much wider or higher, and the boxes are laid out anew. SIGN: the one size of letters that is ever asked for, see write()
/** a line as the page is told of it */
export const told = p => ({ from: p.a, to: p.b, link: p.link, count: p.count, sum: p.sum, net: p.net, large: p.large && { files: p.files, tests: p.tests, all: p.all } });
export class NestingMap {
  constructor(canvas, on = {}) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.ruler = document.createElement('canvas').getContext('2d'); this.on = on; this.world = null; this.here = null; this.names = null; this.told = null; this.list = []; this.flips = new Map();
    this.above = this.top = 0;      // above: how much at the upper edge the page has laid something in front of; top: how much of it the map leaves free, see lid()
    this.wide = new Map(); this.cut = new Map(); this.pins = new Map(); this.tints = new Map(); this.asked = false; this.fly = null; this.trail = { L: [null], i: 0 }; this.strands = new Strands(this);
    new ResizeObserver(() => this.size()).observe(canvas); this.hands(); this.size();
  }

  // ---- where things lie: each box has its place (X, Y, w, h) and the scale of what is in it (z) on the poster, once and for all
  show(world) { this.large = null; if (this.world?.at !== world.at) { this.trail = { L: [null], i: 0 }; this.top = this.above; } this.aim = null; this.world = world; this.shots = []; this.honed = []; this.job = this.pic = this.base = null; this.sizes = null; this.here = null; this.names = null; this.across = false; this.strands.others(); this.pins = new Map(); this.told = null; this.ghosts = []; this.hue(world.root, null, 0); this.lay(); if (theirs(world.files).length) this.marks([]); this.whole(false); }
  // the same folder read anew: one stays where one was, on the same box at the same size, as long as that box is still there
  swap(world) {
    const by = new Map(world.nodes.map(x => [x.path, x]));
    if (this.world) for (const o of this.world.nodes) { const k = by.get(o.path); if (k && k !== o && k.concept === o.concept) for (const f of KEPT) if (o[f] !== undefined && (f !== 'rows' || !k.shape?.code)) k[f] = o[f]; }      // the room a box had stays its room: somebody who changes a word moves no box
    if (!this.world || this.untouched) { const h = this.here; this.show(world); this.here = h && world.nodes.find(n => n.path === h.path) || null; return; }
    let n = this.around(); const cam = this.fly ? this.fly.b : this.cam, here = this.here, names = this.names, across = this.across; while (n.up && !by.has(n.path)) n = n.up;
    const a = this.box(n, cam); this.show(world); this.fly = null; this.fly = null; const b = this.box(by.get(n.path) || world.root, { x: 0, y: 0, s: 1 }), s = Math.sqrt(a.w * a.h / (b.w * b.h));
    this.cam = { s, x: a.x + a.w / 2 - (b.x + b.w / 2) * s, y: a.y + a.h / 2 - (b.y + b.h / 2) * s }; this.untouched = false; this.here = here && by.get(here.path) || null; this.names = names; this.across = across; this.hold(); this.draw();
  }
  size() {
    const r = this.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3), old = this.W, down = r.top - (this.brim ?? r.top); this.brim = r.top; if (down) for (const a of this.fingers?.values() || []) a.y -= down;      // a finger that is down stays at its place on the screen
    this.W = r.width; this.H = r.height; this.window = globalThis.innerWidth; this.d = d; this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d);
    this.job = this.free = null; if (!this.world || !this.W || !this.H) return; if (old && this.tapped && performance.now() - this.tapped.t < 900 && this.tapped.x > this.W - 24) { const by = this.tapped.x - (this.W - 60); this.fly = null; this.cam = { ...this.cam, x: this.cam.x - by }; this.tapped = null; }      // it would lie under the panel: only as far as it has to
                       // free, too: a sheet of the old size would come up in every second picture
    const like = shape(this), turned = !old || !this.like || Math.max(like / this.like, this.like / like) > TURNED; if (turned) this.top = this.above; if (this.untouched && turned) { this.pic = this.base = null; this.lay(); }      // a sidebar moves no box; a phone that is turned does
    if (down && old && !turned && !this.untouched) this.steady(down);
    if (this.untouched || !old) this.whole(false); else this.draw(true); if (this.pic) this.paint();      // at once, or the empty canvas would be seen for a moment: the picture there is, until the new one is painted
  }
  /** a tap is held against what one sees. Right after a change the new map has no picture yet, and a line may have come above the map that nobody has told us of: both are made good now, or the second of two fast taps would meet something else */
  settle() { const r = this.c.getBoundingClientRect(); if (r.top !== this.brim || r.width !== this.W || r.height !== this.H) this.size(); if (!this.pic && this.world && this.W && this.H) this.paint(); }
  /** the upper edge of the map went down by so much, or up: a line came above it, or went. No box moves on the screen for that, above all not the one under the finger. Only what was tapped just now, or what somebody went to, does not vanish behind the edge: then the map gives way, as far as it has to */
  steady(down) {
    const cam = this.fly ? this.fly.b : this.cam, n = this.aim?.cam === cam && this.aim.n, hit = this.tapped && performance.now() - this.tapped.t < 5000 ? this.tapped : null, high = hit ? hit.y - 24 : n ? this.box(n, cam).y - 8 : Infinity, by = down > 0 ? Math.min(down, Math.max(0, high)) : down;
    if (this.tapped) this.tapped.y -= by; if (this.fly) this.fly = { ...this.fly, a: { ...this.fly.a, y: this.fly.a.y - by }, b: { ...cam, y: cam.y - by } }; this.cam = { ...this.cam, y: this.cam.y - by }; if (n) this.aim = { n, at: this.aim.at, cam: this.fly ? this.fly.b : this.cam };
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
  lay_once() { this.stands_at = (this.stands_at || 0) + 1; this.like = shape(this); if (!this.quiet) this.strands.anew(); this.stands = new Map(); const r = this.world.root; this.big(r, this.W && this.H ? this.like : 1.4); this.put(r, 0, 0, 1); if (!this.quiet) this.strands.same?.(); }
  shown(n) { return n.isPicture ??= !!n.file && n.file === n.path && n.dir === undefined && !n.concept && !!this.world.files.bytes && pictured(n.file, n.size); }
  text(n) {                                               // how many rows its text takes; a file is measured by its size, so that nothing moves when it is read
    if (n.file && n.dir === undefined && !n.concept || n.ghost && !n.texts?.length) return n.closed || n.file && !readable(n.file) ? 0 : Math.ceil((n.size || 0) / 30);
    if (n.rowsOf !== undefined) return n.rowsOf; let R = this.lines_of(n).length;           // counted once: what is read later is made to fit into the room kept for it
    if (n.concept && !n.got) { this.sizes ??= new Map(this.world.files.list.map(f => [f.path, f.size])); for (const f of new Set([n.file, ...(n.md || [])])) if (f && !/\.toml$/.test(f) && !n.kids.some(k => k.file === f) && !(n.texts || []).some(([t]) => f.endsWith(t))) R += Math.ceil((this.sizes.get(f) || 0) / 45); }
    return n.ghost ? R : n.rowsOf = R;
  }
  col(n) { if (n.colOf !== undefined) return n.colOf; const L = n.file && n.file === n.path && !n.concept ? null : this.lines_of(n); return n.colOf = (L?.length ? Math.min(WIDE, Math.max(26, L.wide)) : WIDE) * T * .602 + 18; }      // how wide a column of its text is: as its longest row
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
        this.even(K); const most = Math.max(0, ...K.filter(k => !k.sub).map(k => k.w * k.h)); for (const k of K) if (k.sub) { const f = Math.max(1, Math.sqrt(most / (k.w * k.h)) / 3); k.w *= f; k.h *= f; k.g *= f; }      // a repository with little in it yet is still one of the large things here
      }
      const L = K.filter(k => !k.ghost), G = K.filter(k => k.ghost), flow = n.lay === 'down' || n.lay === 'right';
      if (flow || code) {
        const [kw, kh] = flow ? this.row(n, [...L, ...G]) : this.pack(n, [...L, ...G], like);
        if (code) { const a = Math.max(1, Math.round(Math.sqrt(R * T * ROW * 1.25 / col))), area = a * col * z * (Math.ceil(R / a) * T * ROW * z + 40) * 1.25; n.inner = Math.sqrt(area / (kw * kh)); }
        const top = own ? n.own.h + 14 : 0; for (const k of K) k.ry += top; iw = Math.max(iw, kw * n.inner); ih = top + kh * n.inner;
      } else {                                              // a bag: the largest first, its own text at the top left, and of several widths the one that leaves the least empty
        const by = size => L.map((k, i) => [k, i]).sort((a, b) => !!a[0].legal - !!b[0].legal || size(b[0]) - size(a[0]) || a[1] - b[1]).map(x => x[0]), orders = [k => k.h, ...(L.length > 2 && L.length < 60 ? [k => k.w, k => k.w * k.h] : [])].map(by); let best = null, S;
        for (const o of own ? [...new Set([1, c, c + 1, Math.ceil(c / 2)])].map(block) : [null]) for (const T of orders) { const r = this.pack(n, [...(o ? [o] : []), ...T, ...G], like); if (!best || r[2] < best[0][2] * .999) { best = [r, o]; S = T; } }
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
    let w = Math.max(iw, n.kids.length ? 200 : 170), h = Math.max(ih, 6); const ahead = n.front ? n.front.w * 1.2 : 0; if (n.ahead !== ahead) { n.ahead = ahead; n.least = undefined; } if (n.concept) w = Math.max(w, n.least ??= Math.max(Math.min(560, this.long(n.name, 15, true) * 1.08 + ahead), Math.min(860, this.long(String(n.says || '').slice(0, 400), T) / 3 * 1.15)));      // the name and the sentence of a concept are never cut. What stands before the name, such as a tick, is known only after its program has drawn it: then the width is reckoned anew
    const m = Math.max(9, Math.sqrt(w * h) * .012) * (n.sub ? 3 : 1), says = n.says ? String(n.says).slice(0, 400) : '';
    // the name: as large as the box can bear, and never wider than it
    const px = Math.max(15, Math.min(Math.sqrt(w * h) * (n.kids.length ? .068 : .05), (w - 2 * m) * .94 / Math.max(1, this.long(n.name, 1, true) + (n.front ? n.front.w / T : 0)))), q = Math.max(T, px * .36), at = n.front ? n.front.w * px / T : 0, rows = n.rows ??= says ? Math.min(3, Math.ceil(this.long(says, q) / (w - 2 * m - at) * 1.08)) : n.concept || n.got || n.ghost ? 0 : 1;      // a file or folder that isn't read yet keeps a row free for its sentence
    n.head = { px, q, rows, h: px * 1.25 + rows * q * 1.3 + px * .22, m }; this.edge(n, w, Math.max(T, Math.sqrt(w * h) * .024)); n.w = (w + 2 * m) * size; n.h = (h + n.head.h + n.foot.h + 2 * m) * size;
    // a file keeps the size it had first: whatever is found in it later is made to fit, so no other box moves
    if (n.file && n.file === n.path && !n.concept) { if (!n.first) n.first = [n.w, n.h]; else if (n.kids.length) this.fit(n, ...n.first); else [n.w, n.h] = n.first; }
  }
  /** the lower edge of a box: small signs for the pages on the web that it names, and for what it was built for and is another version now. They have their own room, so they lie over nothing */
  edge(n, w, q) {
    const S = []; for (const p of n.pages || []) S.push({ t: `↗ ${p.host}`, url: p.url, c: null }); for (const l of n.links || []) if (l.built && !l.built.fits) S.push({ to: l.built.at, t: `${l.built.at ? '→ ' : ''}${l.to.name}: built for ${l.built.want}, now ${l.built.fits === false ? l.built.now : 'not known'}`, c: ODD[l.built.fits === false ? 2 : 1] });
    const F = n.foot = { L: [], h: 0, w }; if (!S.length) return; if (S.length > SIGNS) S.splice(SIGNS - 1, S.length, { t: `and ${S.length - SIGNS + 1} more`, c: ODD[1] }); const h = q * 1.7, g = q * .45; let x = 0, y = g;
    for (const s of S) { const most = w - q * 1.2; if (this.long(s.t, q, true) > most) s.t = s.url ? this.tail(s.t.slice(2), q, most) : this.short(s.t, q, most, true); const a = this.long(s.t, q, true) + q * 1.2; if (x && x + a > w) { x = 0; y += h + g; } F.L.push({ ...s, x, y, w: a, h, q }); x += a + g; } F.h = y + h;
  }
  /** the name of a host that is too long loses its beginning: its end says whose it is */
  tail(host, px, w) { let i = 0; while (i < host.length - 1 && this.long('↗ …' + host.slice(i), px, true) > w) i++; return '↗ …' + host.slice(i); }
  /** where the signs of a box begin on the poster, and their scale. A way of drawing may give the box less room than it asked for */
  feet(n) { const s = n.z, m = n.head.m, k = Math.min(1, (n.w / (n.g || 1) - 2 * m) / n.foot.w); return { x: n.X + m * s, y: n.Y + n.bh - m * s - n.foot.h * s * k, z: s * k }; }
  signs(n) {
    const g = this.g, { cam } = this, F = this.feet(n), z = F.z * cam.s; for (const s of n.foot.L) {
      const x = cam.x + F.x * cam.s + s.x * z, y = cam.y + F.y * cam.s + s.y * z, w = s.w * z, h = s.h * z, f = s.q * z; if (h < .5 || x > this.W || y > this.H || x + w < 0 || y + h < 0) continue; const R = h * .3;
      g.beginPath(); if (g.roundRect && h > 6) g.roundRect(x, y, w, h, R); else g.rect(x, y, w, h); g.fillStyle = s.c || (f < 3 ? WEB : '#fff'); g.fill(); if (!s.c && f >= 3) { g.strokeStyle = WEB; g.lineWidth = Math.max(.6, h * .06); g.stroke(); }
      if (f >= 3) { g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = s.c ? '#fff' : WEB; this.write(s.t, x + f * .6, y + h * .52, f, true); }
    }
  }
  /** the sign under this place of the screen that leads somewhere: {url}, or {to: the box where the newer version stands}. Only where its words can be read: nobody is led somewhere they could not see */
  page_at(x, y, finger) {
    const n = this.under(x, y, true); if (!n?.foot?.L.length || this.large?.parts.has(n)) return null; const F = this.feet(n), { cam } = this, z = F.z * cam.s, r = finger ? 7 : 1;
    let best = null; for (const s of n.foot.L) { if (!s.url && !s.to || s.q * z < 8) continue; const a = cam.x + F.x * cam.s + s.x * z, b = cam.y + F.y * cam.s + s.y * z, d = Math.max(a - x, x - a - s.w * z, b - y, y - b - s.h * z, 0); if (d <= r && (!best || d < best.d)) best = { d, s }; } return best && best.s;
  }
  /** beside a very large box one with less in it would be a speck. So the small ones stand larger, the more the smaller they are: a hundredth of the room becomes a thirtieth. Who is larger stays larger, and what is only a file stays as it is */
  even(K) { const L = K.filter(k => !k.ghost && !k.legal && (k.concept || k.kids.length && k.dir !== undefined)); if (L.length < 2) return; const most = Math.max(...L.map(k => k.w * k.h)); for (const k of L) { const f = Math.min(3, (most / (k.w * k.h)) ** EVEN); k.w *= f; k.h *= f; k.g *= f; } }
  // one under the other, or one beside the other. A long row is folded like the lines of a text, in the same order: else it is a thread, too thin to read, with nothing beside it
  row(n, L) {
    const g = n.gap = this.gaps(L) * 2.4, d = n.lay === 'down'; let W = 0, H = 0;
    for (const k of L) if (d) { k.rx = 0; k.ry = H; H += k.h + g; W = Math.max(W, k.w); } else { k.ry = 0; k.rx = W; W += k.w + g; H = Math.max(H, k.h); }
    const long = d ? H - g : W - g, wide = d ? W : H; for (const k of L) k.fold = 0; if (long < wide * LONG || L.length < 5 || n.draw?.fold === false) return d ? [W, H - g] : [W - g, H];
    const size = k => d ? k.h : k.w, many = most => { let c = 1, at = 0; for (const k of L) { if (at && at + size(k) > most) { c++; at = 0; } at += size(k) + g; } return c; }, want = Math.ceil(Math.sqrt(long / wide / 2)); let lo = Math.max(...L.map(size)), hi = long;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (many(m) > want) lo = m; else hi = m; } let c = 0, at = 0, side = 0, row = 0, far = 0;      // the shortest lines that need no more of them
    for (const k of L) { if (at && at + size(k) > hi + .01) { c++; at = 0; side += row + g; row = 0; } k.fold = c; if (d) { k.ry = at; k.rx = side; } else { k.rx = at; k.ry = side; } at += size(k) + g; far = Math.max(far, at - g); row = Math.max(row, d ? k.w : k.h); }
    return d ? [side + row, far] : [far, side + row];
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
  all() { const r = this.world.root, H = this.H - this.top, s = Math.min((this.W - 16) / r.bw, (H - 16) / r.bh); return { s, x: (this.W - r.bw * s) / 2, y: this.top + Math.max(8, Math.min((H - r.bh * s) / 2, 60)) }; }
  /** something lies in front of the upper edge, so high, or nothing any more. What goes by itself moves no box: its place becomes map, and is used from the next time on that somebody goes somewhere or turns the phone */
  lid(h) { this.above = h; if (h > this.top || !this.world) this.top = h; this.draw(); }

  /** somebody asked for what the page lays there now. Where the map has used that strip, it makes room, so that nothing of it is covered */
  room(h) {
    const by = h - this.top, cam = this.fly ? this.fly.b : this.cam, n = this.aim?.cam === cam && this.aim.n; this.lid(h); if (!this.cam || by <= 0) return;
    if (this.untouched) this.size(); else if (n) this.go(n, false, this.aim.at); else { this.fly = null; this.cam = { ...cam, y: cam.y + by }; this.draw(true); }
  }

  // ---- going somewhere
  /** somebody goes into a box or to the whole map: now the page may lay something in front of the upper edge, before the place for the boxes is reckoned */
  jumps() { this.on.onJump?.(); this.top = this.above; }
  whole(soft = true) { if (!this.world) return; if (soft) { this.leave(); this.jumps(); } this.untouched = true; this.to(this.all(), soft); }
  go(n, soft = true, at = null) {
    const low = this.on.covered?.() || 0; if (soft) { if (soft === 'back') this.top = this.above; else { this.leave(); this.jumps(); } }
    this.untouched = !n.up; this.to(at && this.approach(n, at, low, true) || this.seat(n, low), soft); this.aim = { n, at, cam: this.fly ? this.fly.b : this.cam };
  }
  /** how the map stands once one is at this box; low: so much of it lies under a card */
  seat(n, low = 0) {
    if (!n.up) return this.all(); const b = this.box(n, { x: 0, y: 0, s: 1 }), up = 44 + this.above, H = this.H - low - up, m = 12, s = Math.min((this.W - 2 * m) / b.w, (H - m) / b.h, 2.4 / n.z);
    return { s, x: this.W / 2 - (b.x + b.w / 2) * s, y: up + (H - m) / 2 - (b.y + b.h / 2) * s };
  }
  /** how large the name of a box stands on the screen */
  type(n, cam = this.cam) { return n.head ? (n.head.line ? T : n.head.px) * n.z * cam.s : Infinity; }
  /** how the map stands once a finger has led to this box, or null where its name couldn't be read there; at: the place under the finger, in the measures of the map. As a whole, where that is large enough. A phone held sideways is too low for it: there the box may be taller than the picture, with its name on top and the place under the finger still in sight. last: no box has both in sight, so the place alone has to be */
  approach(n, at, low = 0, last = false) {
    const whole = this.seat(n, low); if (this.type(n, whole) >= READ) return whole; if (!n.up || !n.head) return null;
    const b = this.box(n, { x: 0, y: 0, s: 1 }), up = 12 + this.above, end = this.H - low - 24, s = READ * 1.1 / this.type(n, { s: 1 }); if (b.w * s > this.W - 24) return null;
    const y = up - b.y * s, over = at[1] * s + y - end; if (over > 0 && !last) return null; return { s, x: this.W / 2 - (b.x + b.w / 2) * s, y: y - Math.max(0, over) };
  }
  /** a finger on a box whose name can't be read there: the box to go to, or null where the card is the answer. A finger covers what is smaller than itself, so the smallest box around it that isn't comes first; where that one can be read already, or couldn't be read from near either, the next one further in, down to one of 6 points: it lies right under the finger, and there is no other way to it */
  closer(x, y) {
    const t = this.on.onNear && !this.large && this.topmost(x, y, 6)?.[0], now = this.fly ? this.fly.b : this.cam; if (!t || t.home || t.ghost || this.type(t, now) >= READ) return null;
    const wide = this.topmost(x, y, 44)?.[0], L = []; for (let n = t; n; n = n.up) { L.unshift(n); if (n === wide) break; }
    const at = [(x - this.cam.x) / this.cam.s, (y - this.cam.y) / this.cam.s], far = L.filter(n => this.type(n, now) < READ), grows = c => c && c.s >= now.s * 4 / 3;      // a tap that enlarges by less than a third hardly seems to do anything: then rather the next one further in
    return far.find(n => this.type(n, this.seat(n)) >= READ && grows(this.seat(n))) || far.find(n => grows(this.approach(n, at))) || far.find(n => this.type(n, this.seat(n)) >= READ) || far.find(n => this.approach(n, at)) || far.reverse().find(n => this.approach(n, at, 0, true)) || null;
  }
  // The places one jumped from and to, as a browser keeps its pages. Only a jump makes a new one; moving and zooming by hand belong to the place one is at.
  // Each is kept as the box around it and how it lies on the screen, so it is found again when the poster was laid out anew
  place() { const cam = this.fly ? this.fly.b : this.cam, n = this.untouched ? this.world.root : this.aim?.cam === cam ? this.aim.n : this.around(cam); return { path: n.path, name: n.name, whole: !!this.untouched, x: ((this.W / 2 - cam.x) / cam.s - n.X) / n.bw, y: ((this.H / 2 - cam.y) / cam.s - n.Y) / n.bh, k: cam.s * Math.sqrt(n.bw * n.bh), here: this.left === undefined ? this.here?.path ?? null : this.left, bare: this.left === undefined ? !!this.on.bare?.() : !!this.bare, above: this.above }; }
  leave() { this.wished = null; if (!this.cam) return; const T = this.trail; T.L[T.i] = this.place(); T.L.length = T.i + 1; T.L.push(null); T.i++; this.left = undefined; if (T.L.length > 200) { T.L.shift(); T.i--; } }
  /** [{path, name, now}]: the first one is the oldest; now: where one is */
  get places() { if (!this.world || !this.cam) return []; const { L, i } = this.trail; return L.map((p, j) => { const { path, name } = j === i ? this.place() : p; return { path, name, now: j === i }; }); }
  /** back to where one was before the last jump, and forth again; false when there is nothing on that side. Which box was chosen there: chosen */
  get chosen() { return this.trail.L[this.trail.i]?.here ?? null; }
  /** was it chosen without its card? Then going back brings none */
  get alone() { return !!this.trail.L[this.trail.i]?.bare; }
  back() { return this.turn(-1); }
  forth() { return this.turn(1); }
  turn(by) { this.wished = null;
    const T = this.trail, p = T.L[T.i + by]; if (!this.world || !this.cam || !p) return false; T.L[T.i] = this.place(); T.i += by; this.top = this.above; if (p.whole) { this.untouched = true; this.to(this.all(), true); return true; }
    const by_path = new Map(this.world.nodes.map(n => [n.path, n])); let q = p.path, n = by_path.get(q); if (!n) { while (q && !by_path.has(q)) q = q.split('/').slice(0, -1).join('/'); this.untouched = false; this.go(by_path.get(q) || this.world.root, 'back'); return true; }      // that box is gone: the nearest one around it
    const s = p.k / Math.sqrt(n.bw * n.bh); this.untouched = false; this.to({ s, x: this.W / 2 - (n.X + p.x * n.bw) * s, y: this.H / 2 - (n.Y + p.y * n.bh) * s + Math.max(0, this.above - (p.above || 0)) }, true); return true;      // where the row wasn't there yet, what stood at the upper edge stands below it now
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
  zoom(f, x = this.W / 2, y = (this.H + this.above) / 2) { if (!this.world) return; const s = Math.max(this.all().s * .5, Math.min(60, this.cam.s * f)); f = s / this.cam.s; this.untouched = false; this.fly = null; this.cam = { s, x: x - (x - this.cam.x) * f, y: y - (y - this.cam.y) * f }; this.draw(true); }
  pan(dx, dy) { if (!this.world) return; this.untouched = false; this.aim = null; this.fly = null; this.cam.x += dx; this.cam.y += dy; this.hold(); this.draw(true); }
  hold() { const r = this.rootBox(), k = 60; this.cam.x = Math.min(this.W - k, Math.max(k - r.w, this.cam.x)); this.cam.y = Math.min(this.H - k, Math.max(k - r.h, this.cam.y)); }

  // the poster is laid out anew: what stood in the middle stays in the middle, at the same size
  stay(change) {
    if (!this.cam || this.untouched) { change(); this.whole(false); return; }
    const n = this.around(), a = this.box(n), s = this.cam.s; this.fly = null; change(); this.cam = { s, x: a.x - n.X * s, y: a.y - n.Y * s }; this.hold(); this.draw();
  }

  // ---- what the page asks for
  /** lets go of the last thing: the lifted line, or else the chosen box, or else what the page shows beside the map. The camera stays where it is. Gives 'line', 'box' or null */
  release() { if (this.strands.thread) { this.strands.lift(null); this.on.onLine?.(null, []); return 'line'; } clearTimeout(this.telling); const was = this.here; if (was) this.select(null); this.on.onSelect?.(null); return was ? 'box' : null; }
  /** hold: a line, as onLine gives it, that stays lifted: somebody follows it to its end */
  select(n, hold = null) { this.here = n; this.strands.others(); this.strands.hold = hold; this.draw(true); }
  /** names: the sorts to be shown, or null. across: of these only what crosses the border of a repository; without names every sort that stands in the files */
  lines(names, { across = false, net = null } = {}) { this.names = names && new Set(names); this.net = net && new Set(net); this.across = !!across; this.strands.others(); this.draw(true); }
  /** only the large parts, drawn empty, with the lines between them (large.js); null: everything again. No box moves */
  parts(sum) { this.large = sum ? new Large(this, sum) : null; this.strands.others(); this.draw(); this.since = this.stamp; }      // the arrows come with the empty boxes, not over the full ones, and the thin lines with the full ones
  // the answers to a question: Map node → {yes, text}. What lies around an answer stays bright, too, or one wouldn't see where it is
  answers(on) { this.told = on; this.path = on && new Set(); for (let n of on ? on.keys() : []) for (; n; n = n.up) this.path.add(n); this.draw(); }
  changed(n) { if (!n) this.strands.changed(null); else { const inside = !!(n.kids.length && n.dir === undefined && !n.concept && n.w); this.strands.changed(n, inside); n.cut = null; this.inks(n); if (inside) { this.stands.clear(); const { w, h } = n; this.big(n); if (!n.first) this.fit(n, w, h); this.put(n, n.X, n.Y, n.z); } } const still = this.world.reader && !this.world.reader.filled; if (!n && still) this.draw(true); else if (!n || n === this.here || !still) this.draw(); else this.soon(); }
  /** while hundreds of files come in, the poster is painted anew a few times, not for each of them; and where painting it is slow, less often, so that reading goes on */
  soon() { this.waits ??= setTimeout(() => { this.waits = undefined; this.began = performance.now(); this.draw(); }, Math.max(SOON, Math.min(4000, (this.took || 0) * 4))); }
  // a file that was read keeps its place and size; what was found in it is made to fit there
  fit(n, w, h) { const { m, h: top } = n.head, W = w - 2 * m, H = h - top - 2 * m, kw = Math.max(...n.kids.map(k => k.rx + k.w)), kh = Math.max(...n.kids.map(k => k.ry + k.h)); n.inner = Math.min(W / kw, H / kh); n.w = w; n.h = h; }
  // proposed changes: what is new or moved gets a box of its own where it would lie; nothing else moves away from its place except its neighbours
  // What is not committed in a repository inside is marked the same way, but belongs to that one: a tap on its new box leads to the repository, which lists it
  marks(list) {
    for (const g of this.ghosts || []) g.up.kids = g.up.kids.filter(k => k !== g);
    this.ghosts = []; this.strands.others(); this.list = list; this.pins = new Map(); const at = new Map(); for (const n of this.each()) at.set(n.path, n);
    for (const p of [...list, ...theirs(this.world.files)]) {
      let q = p.path; while (q && !at.has(q)) q = q.split('/').slice(0, -1).join('/');        // a change in a file that is no box of its own shows on the box around it
      const n = at.get(q) || this.world.root; if (p.do !== 'add') this.pins.set(n, this.pins.get(n) && p.do === 'note' ? this.pins.get(n) : this.pins.get(n) === 'edit' ? 'edit' : p.do === 'edit' || p.do === 'note' || q === p.path ? p.do : 'edit');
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
  /** what a box says, with the ticks that were tapped and that it doesn't know yet: "field file" → yes or no, see flipped in app.js */
  says(n) { if (!this.flips.size || !n.file) return n.data; const d = { ...n.data }; for (const [k, v] of this.flips) { const i = k.indexOf(' '); if (k.slice(i + 1) === n.file) d[k.slice(0, i)] = v; } return d; }
  paint() {
    const same = p => p && p.stamp === this.stamp && p.w === this.W && p.h === this.H && p.cam.s === this.cam.s && p.cam.x === this.cam.x && p.cam.y === this.cam.y;
    if (!this.job && !same(this.pic)) this.job = this.begin();
    if (this.job && this.go_on(this.job, this.pic ? 8 : 1e9)) { const p = this.job, r = this.rootBox(p.cam); this.job = null; if (this.began) { this.took = performance.now() - this.began; this.began = 0; } this.free = this.pic?.c.width === p.c.width && this.pic.c.height === p.c.height ? this.pic.c : null; this.pic = p; if (r.x >= -1 && r.y >= -1 && r.x + r.w <= this.W + 1 && r.y + r.h <= this.H + 1 && this.base?.stamp !== p.stamp) { const c = this.base?.c.width === p.c.width && this.base.c.height === p.c.height ? this.base.c : this.sheet(); c.getContext('2d').drawImage(p.c, 0, 0); this.base = { c, cam: p.cam, stamp: p.stamp, w: p.w, h: p.h }; } this.ask(p.want); }
    const g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalAlpha = 1; g.fillStyle = '#dfe3ea'; g.fillRect(0, 0, this.W, this.H);
    const at = p => { const s = this.cam.s / p.cam.s; return { x: this.cam.x - p.cam.x * s, y: this.cam.y - p.cam.y * s, w: p.w * s, h: p.h * s }; }, show = (p, q) => g.drawImage(p.c, q.x, q.y, q.w, q.h), q = at(this.pic);
    if (same(this.pic)) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.pic.c, 0, 0); g.setTransform(this.d, 0, 0, this.d, 0, 0); }
    else { if (this.base && this.base.cam !== this.pic.cam && (q.x > 0 || q.y > 0 || q.x + q.w < this.W || q.y + q.h < this.H)) show(this.base, at(this.base)); show(this.pic, q); this.draw(true); }
    if (this.large) this.rings(); if (this.told) g.globalAlpha = .3; this.strands.paint(g); g.globalAlpha = 1; this.strands.shine(g);      // a question is asked: the lines stand back, and no answer lies below one. The outer box has the last word, as in the picture below
    if (this.told) for (const [n, a] of [...this.told].filter(x => x[1].text).sort((x, y) => y[0].deep - x[0].deep)) { const r = this.box(n); if (r.x < this.W && r.y < this.H && r.x + r.w > 0 && r.y + r.h > 0 && Math.min(r.w, r.h) > 20) this.answer(a, r); }
    if (!this.large) this.rings(); this.flags(g); this.on.moved?.(this.around());
  }
  sheet() { const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height; return c; }
  begin() { const c = this.free || this.sheet(), g = c.getContext('2d'); this.free = null; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalAlpha = 1; g.setLineDash([]); g.fillStyle = '#dfe3ea'; g.fillRect(0, 0, this.W, this.H); return { c, g, w: this.W, h: this.H, cam: { ...this.cam }, stamp: this.stamp, seen: [], want: [], todo: [[this.world.root, 1]] }; }
  /** a map of its own for a small world that stands nowhere, laid out by the same rules; it can snap() the boxes in there. A box with a way of drawing is plain in it until prepare() has asked for its drawing, through the same lock, and lay() has laid it out again */
  apart(world) { const q = Object.create(this); Object.assign(q, { world, sizes: null, quiet: true, told: null, large: null, pins: new Map(), figures: this.figures ??= new Map() }); q.hue(world.root, null, 0); q.lay(); return q; }
  /** one box as it stands on the map, painted once more on a canvas of its own, at most so wide and high: the same drawing, and nothing on the map changes. Its letters are at most as large as in a text; what is higher than the canvas is cut off below, and then c.cut is true; for less than 20 points, which may be only its border, the canvas grows instead (not with a way of drawing: room is kept for it before it comes). large: as large as its text is easy to read, whatever the name takes. false: it has no place on the map yet; null: it is too much to be painted in so many milliseconds */
  snap(n, c, wide, high, large, ms = 300) {
    if (!n.head || !n.bw) return false; const s = Math.min(wide / n.bw, large ? 14 / (T * n.z) : 16 / ((n.head.line ? T : n.head.px) * n.z)), w = Math.ceil(n.bw * s) + 2, all = Math.ceil(n.bh * s) + 2, h = all <= high + (n.shape ? 0 : 20) ? all : high, d = Math.min(this.d, Math.sqrt(1.2e7 / (w * h))); c.cut = all > h; c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.width = w + 'px'; c.style.height = h + 'px';
    const q = Object.create(this); Object.assign(q, { d, W: w, H: h, cam: { s, x: 1 - n.X * s, y: 1 - n.Y * s }, free: c, job: null, pic: null, told: null, large: null, pins: new Map(), shots: [], honed: [] });
    const j = q.begin(); j.todo = [[n, 1]]; return q.go_on(j, ms) || null;
  }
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
    if (!want.length) return; const L = want.slice(0, 6); clearTimeout(this.later); this.later = setTimeout(async () => { const w = this.world; await this.strands.laid(4000); if (this.world !== w) return; for (const n of L) if (n.picture) this.hone(n); else if (!n.sent) { n.sent = true; Promise.resolve(n.load()).then(() => { n.got = true; this.changed(n); }, () => { n.failed = true; this.draw(); }); } }, 120); }
  // a drawing that stands large on the screen is drawn again, sharp enough to read; such ones are dear, so only a few are kept: those in sight, and then the latest
  hone(n) {
    const p = n.picture, f = p.sharp, S = this.honed; if (!f || n.sharp) return; const size = () => S.reduce((s, n) => s + n.sharp.width * n.sharp.height, 0);
    while (size() > 2.4e7) { const i = S.findIndex(n => n.drawn !== this.pic); if (i < 0) return; const [o] = S.splice(i, 1); o.picture.sharp = o.again; o.sharp = null; }
    const w = this.world; p.sharp = null; n.again = f; f().then(c => { if (n.picture === p && this.world === w) { n.sharp = c; this.honed.push(n); this.changed(n); } }, () => { });
  }
  tint(c, k) { const id = c + k; let v = this.tints.get(id); if (!v) { const n = parseInt(c.slice(1), 16), m = v => Math.round(v + (255 - v) * k); this.tints.set(id, v = `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`); } return v; }
  colour(c) { return /^#[0-9a-f]{6}$/i.test(c) ? c : '#55555f'; }
  one(n, r, veil, todo) {
    if (!n.head) return;                                   // read after the last layout, while another map is on its way: it stands on the map with the next one
    if (r.x > this.W || r.y > this.H || r.x + r.w < 0 || r.y + r.h < 0) return;
    const g = this.g, ink = this.colour(n.ink), least = Math.min(r.w, r.h), pin = this.pins.get(n), said = this.told?.get(n), s = this.cam.s * n.z; if (this.told && !this.path.has(n) && !this.under_answer(n)) veil = Math.min(veil, this.fade ?? .16);
    g.globalAlpha = veil; this.seen.push([n, r]);
    if (least < 2.5) { g.fillStyle = pin ? MARK[pin] : this.tint(ink, .55); g.fillRect(r.x, r.y, r.w, r.h); return; }                  // smaller than a grain: only its colour is left of it
    const x = Math.max(r.x, -20), y = Math.max(r.y, -20), w = Math.min(r.x + r.w, this.W + 20) - x, h = Math.min(r.y + r.h, this.H + 20) - y, R = Math.min(9, least * .05), line = Math.max(.4, Math.min(2.2, least * .012));
    g.beginPath(); if (R > 1.5 && g.roundRect) g.roundRect(x, y, w, h, R); else g.rect(x, y, w, h);
    if (n.sub) this.border(x, y, w, h, R, Math.max(1.3, Math.min(10, n.head.m * s * .3)), pin ? MARK[pin] : INK);
    if (this.large?.one(n, r, g, ink)) { if (said) todo.push([n, veil, said]); return; }
    g.fillStyle = this.tint(ink, n.kids.length ? (n.deep % 2 ? .84 : .91) : .965); g.fill(); g.lineWidth = pin ? Math.max(3, line) : line; g.strokeStyle = pin ? MARK[pin] : this.tint(ink, .2); if (n.ghost || n.border !== undefined || pin === 'remove') g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]);
    if (n.sub && !n.head.line) this.strip(n, x, y, w, h, R, r, s, pin ? MARK[pin] : INK); this.name(n, r, s, n.sub && !n.head.line ? '#ffffff' : ink); if (n.fig) { const X = r.x + n.head.m * s, Y = r.y + (n.head.h + n.head.m) * s; this.within(r.x, r.y, r.w, r.h, () => paint(this, n.fig.marks, X, Y, s, ink, this.says(n))); }
     if (n.own.h || !n.fig && n.dir === undefined && !n.kids.length) this.words(n, r, s, ink); if (n.foot.L.length) this.signs(n);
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
    if (n.head.line) { this.within(r.x, r.y, r.w, n.head.h * s, () => paint(this, n.head.line, r.x, r.y, s, ink, this.says(n))); return; }
    const g = this.g, { px, q, rows, m } = n.head, p = px * s, at = n.front ? n.front.w * p / T : 0, l = r.x + m * s + at, w = r.w - 2 * m * s - at; if (p < 1.2 || r.y + n.head.h * s < 0) return; let y = r.y + (m * .7 + px * .62) * s, a = this.long(n.name, p, true);
    if (at) this.within(r.x, r.y, m * s + at, n.head.h * s, () => paint(this, n.front.marks, r.x + m * s, y - p * .5, p / T, ink, this.says(n)));
    if (p < 3) { g.fillStyle = this.tint(ink, .25); g.fillRect(l, y - p * .25, Math.min(a, w), p * .5); return; }
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = ink; this.write(a > w * 1.01 ? this.short(n.name, p, w, true) : n.name, l, y, p, true);
    const k = Math.max(9, px * .4) * s, word = String(n.kind || '').replace(/[_-]/g, ' '), kind = [['folder', 'file', 'thing'].includes(word) ? '' : word, n.sub && 'repository'].filter(Boolean).join(' · '); if (k > 3 && kind && a + this.long(kind, k) + k * 1.4 < w) { g.fillStyle = n.sub ? '#d5d5de' : '#4a4a55'; this.write(kind, l + a + k, y + p * .12, k); }
    if (rows) { const f = q * s; y += (px * .55 + q * .75) * s; if (f < 3) { g.fillStyle = n.sub ? '#9a9aa6' : this.tint(ink, .5); for (let i = 0; i < rows; i++) g.fillRect(l, y - f * .25 + i * f * 1.3, w * (i === rows - 1 ? .7 : .97), f * .5); return; } g.fillStyle = n.sub ? '#fff' : INK; const L = n.said?.k === n.says + rows ? n.said.L : (n.said = { k: n.says + rows, L: this.wrap(String(n.says).slice(0, 400), q, n.w / (n.g || 1) - 2 * m - at / s, rows) }).L; L.forEach((x, i) => this.write(x, l, y + i * f * 1.3, f)); }
  }
  // its text, whole, in columns; from afar the rows are only strokes, as on a real poster
  words(n, r, s, ink) {
    const g = this.g, { m, h: top } = n.head, x = r.x + (m + n.own.rx) * s, y = r.y + (top + m + n.own.ry) * s, part = n.kids.length || n.fig, W = (part ? n.own.w : n.w / (n.g || 1) - 2 * m) * s, H = (part ? n.own.h : n.h / (n.g || 1) - top - n.foot.h - 2 * m) * s; if (y > this.H || y + H < 0 || x > this.W || x + W < 0 || H < 2) return;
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
    const g = this.g, d = n.lay === 'down', K = n.kids.filter(k => !n.held?.has(k) && k.border === undefined).sort((a, b) => (a.fold || 0) - (b.fold || 0) || (d ? a.Y - b.Y : a.X - b.X)), a = n.gap * n.inner * s * .3; if (a < 1) return; g.fillStyle = this.tint(ink, .1);
    for (let i = 1; i < K.length; i++) { const p = this.box(K[i - 1]), q = this.box(K[i]); if ((K[i].fold || 0) !== (K[i - 1].fold || 0)) { this.onward(p, q, d, n.gap * n.inner * s / 2, a); continue; }
      const x = d ? p.x + Math.min(p.w, q.w) / 2 : (p.x + p.w + q.x) / 2, y = d ? (p.y + p.h + q.y) / 2 : p.y + Math.min(p.h, q.h) / 2; g.beginPath(); if (d) { g.moveTo(x - a, y - a * .7); g.lineTo(x + a, y - a * .7); g.lineTo(x, y + a * .8); } else { g.moveTo(x - a * .7, y - a); g.lineTo(x - a * .7, y + a); g.lineTo(x + a * .8, y); } g.fill(); }
  }
  // where a row goes on in the next line: one arrow from the last box of this line, through the street between the two, to the first box of the next
  onward(p, q, d, half, a) {
    const g = this.g, L = d ? [[p.x + p.w + a * .3, p.y + p.h / 2], [q.x - half, p.y + p.h / 2], [q.x - half, q.y + Math.min(q.h / 2, a * 4)], [q.x - a * .9, q.y + Math.min(q.h / 2, a * 4)]] : [[p.x + p.w / 2, p.y + p.h + a * .3], [p.x + p.w / 2, q.y - half], [q.x + Math.min(q.w / 2, a * 4), q.y - half], [q.x + Math.min(q.w / 2, a * 4), q.y - a * .9]], [x, y] = L[3];
    g.strokeStyle = g.fillStyle; g.lineWidth = Math.max(1.2, a * .45); g.lineJoin = 'round'; g.beginPath(); L.forEach((c, i) => i ? g.lineTo(...c) : g.moveTo(...c)); g.stroke();
    g.beginPath(); if (d) { g.moveTo(x - a * .3, y - a); g.lineTo(x - a * .3, y + a); g.lineTo(x + a * .8, y); } else { g.moveTo(x - a, y - a * .3); g.lineTo(x + a, y - a * .3); g.lineTo(x, y + a * .8); } g.fill();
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
    const out = [], gap = this.long(' ', px, bold); let line = '', at = 0;      // each word is measured once, not every row at every length it had on the way: on a phone that was a second
    for (const word of s.split(/\s+/)) { const l = this.long(word, px, bold); if (!line || at + gap + l <= w) { at += line ? gap + l : l; line = line ? line + ' ' + word : word; continue; } out.push(line); line = word; at = l; if (out.length === most) break; }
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
    if (n.fig && !n.held?.size) L.push([x, y, x + n.fig.w * s, y + n.fig.h * s]); if (n.foot.L.length) { const F = this.feet(n); L.push([F.x, F.y, F.x + n.foot.w * F.z, F.y + n.foot.h * F.z]); } if (n.own.h) L.push([x + n.own.rx * s, y + n.own.ry * s, x + (n.own.rx + n.own.w) * s, y + (n.own.ry + n.own.h) * s]);
    for (const k of n.kids) L.push([k.X, k.Y, k.X + k.bw, k.Y + k.bh]); return L;
  }
  /** what somebody proposed stands on the map as a word, as large as one can read from any distance: a remark, something that goes, something new. A box too small for its word lends it to its place */
  flags(g) {
    this.flagged = []; if (!this.pins.size) return; const said = { add: 'new', edit: 'changed', remove: 'to be deleted', move: 'moves', note: 'remark' }, notes = new Map(), all = []; for (const s of this.list || []) if (s.do === 'note' || s.note) notes.set(s.path, (notes.get(s.path) || 0) + 1);
    for (const [n, p] of this.pins) { const r = this.box(n); if (r.x > this.W || r.y > this.H || r.x + r.w < 0 || r.y + r.h < 0) continue; all.push([n, p, r]);
      if (p === 'remove') { g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.globalAlpha = .16; g.fillStyle = MARK.remove; g.fillRect(r.x, r.y, r.w, r.h); g.globalAlpha = .75; g.strokeStyle = MARK.remove; g.lineWidth = Math.max(1, Math.min(4, r.w * .012)); g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x + r.w, r.y + r.h); g.moveTo(r.x + r.w, r.y); g.lineTo(r.x, r.y + r.h); g.stroke(); g.restore(); } }
    const rank = { note: 0, remove: 1, add: 2, move: 3, edit: 4 }; all.sort((a, b) => rank[a[1]] - rank[b[1]]); g.globalAlpha = 1; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const [n, p, r] of all) {
      const k = notes.get(n.path) || 0, words = p !== 'note' && k ? `${said[p]}, ${k > 1 ? k + ' remarks' : 'remark'}` : p === 'note' && k > 1 ? `${k} remarks` : said[p], w = this.long(words, 13, true) + 14, h = 21, x = Math.max(2, Math.min(this.W - w - 2, r.x + r.w - w + 6)), low = p === 'edit' && n.front && r.y + r.h + 14 < this.H, y = low ? r.y + r.h - 9 : Math.max(this.above + 2, Math.min(this.H - h - 2, r.y - 8));      // beside a tick stands the name right at the upper edge: there the word sits on the lower one, and covers neither
      if (this.flagged.some(f => x < f.x + f.w + 2 && f.x < x + w + 2 && y < f.y + f.h + 2 && f.y < y + h + 2)) continue; this.flagged.push({ n, x, y, w, h });      // where several would lie on each other, the first stands for them; the list beside the map has them all
      g.fillStyle = MARK[p]; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 7); else g.rect(x, y, w, h); g.fill(); g.stroke(); g.fillStyle = '#fff'; this.write(words, x + 7, y + h / 2 + .5, 13, true, false, g);
    }
  }
  /** the box whose word lies under this place of the screen */
  flag_at(x, y) { const f = (this.flagged || []).find(f => x >= f.x - 4 && x <= f.x + f.w + 4 && y >= f.y - 4 && y <= f.y + f.h + 4); return f ? f.n : null; }
  rings() { if (!this.here) return; const r = this.box(this.here), g = this.g; g.globalAlpha = 1; for (const [c, w] of [['#16161a', 7], ['#ffc83d', 4]]) { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); } }
  around(cam) { let n = this.world.root; for (; ;) { const k = n.kids.find(k => { const r = this.box(k, cam); return r.x <= this.W * .3 && r.y <= this.H * .3 && r.x + r.w >= this.W * .7 && r.y + r.h >= this.H * .7; }); if (!k) return n; n = k; } }
  // a mark can stand for something that lies elsewhere: a tap on it means that one
  /** the links of n that its own drawing shows already, as the steps in swimlanes: no line is drawn over them unless one asks for that sort */
  told_by(n) { if (!n.fig || !n.shape || n.plain) return NONE; const L = n.links.filter(l => !l.found); return new Set(n.fig.marks.filter(q => q.to !== undefined && q.k !== 'tick').map(q => L[q.to])); }
  leads(n, x, y, r) { if (!n.fig || !n.shape || n.plain) return null; const s = r.w / n.bw * n.z, X = (x - r.x) / s - n.head.m, Y = (y - r.y) / s - n.head.h - n.head.m, q = n.fig.marks.find(q => q.to !== undefined && X >= q.x && X <= q.x + (q.w ?? q.s) && Y >= q.y && Y <= q.y + (q.h ?? q.s)); return q ? n.links.filter(l => !l.found)[q.to]?.to || null : null; }
  /** the box at this place of the screen. itself: also where its drawing leads to another one */
  under(x, y, itself) { const t = this.topmost(x, y, 24); return t && (!itself && this.leads(...t) || t[0]); }
  /** the last box painted at this place that is so large on the screen: [it, the place in the picture, where it lies there]. While the map stands elsewhere than in the finished picture, which holds only what was in sight there, the map itself is asked */
  topmost(x, y, least) {
    const p = this.pic, c = this.cam; if (!p) return null; if (p.cam.s !== c.s || p.cam.x !== c.x || p.cam.y !== c.y || p.w !== this.W || p.h !== this.H) return this.find(this.world.root, x, y, least);
    const S = p.seen; for (let i = S.length - 1; i >= 0; i--) { const [n, r] = S[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && (Math.min(r.w, r.h) >= least || !n.up)) return [n, x, y, r]; } return null;
  }
  /** the same without a picture, in n and what lies in it: what one() would paint last there */
  find(n, x, y, least) {
    const r = this.box(n), small = Math.min(r.w, r.h); if (!n.head || x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) return null;
    if (small >= 2.5 && !this.large?.parts.has(n)) for (let i = n.kids.length - 1; i >= 0; i--) { const t = this.find(n.kids[i], x, y, least); if (t) return t; } return small >= least || !n.up ? [n, x, y, r] : null;
  }
  /** the tick at this place that shows a field of the very box it stands in: {n, field, right: on the mark itself, not only beside it}. None where a box too small for a finger lies on top: what is behind it isn't meant. A tick may be missed by as much as a finger is wide, but never out of its box */
  field_at(x, y) {
    const t = this.large ? null : this.topmost(x, y, 16), n = t?.[0];      // 16, not 24 as for a box: on a phone the rows of a list are a little lower than 24, and their ticks are in plain sight
    if (!n?.concept || !n.head || this.topmost(x, y, 0)[0] !== n) return null;
    const r = this.box(n), s = this.cam.s * n.z, { px, m, h } = n.head, p = px * s, L = [n.head.line ? [n.head.line, r.x, r.y, s] : n.front && [n.front.marks, r.x + m * s, r.y + (m * .7 + px * .62) * s - p * .5, p / T], n.fig && n.shape && !n.plain && [n.fig.marks, r.x + m * s, r.y + (h + m) * s, s]]; let best = null;
    for (const [marks, X, Y, k] of L.filter(Boolean)) for (const q of marks) if (q.k === 'tick' && q.shows) { const a = q.s * k, u = X + q.x * k, v = Y + q.y * k, off = Math.max(u - x, x - u - a, v - y, y - v - a, 0); if (a >= 8 && off <= Math.max(2, (30 - a) / 2) && !(best?.off <= off)) best = { n, field: q.shows, off, right: off <= 2 }; }
    return best;
  }

  // wished: the lines that lay under the finger when the map went closer instead. The next tap on one of them opens it, and then they are forgotten: who taps there again means the box. While a line is lifted or something is highlighted, lines are what one came for, and they count from far away too
  /** what a tap means: a line, a box, or the ground between the boxes. A line may be missed by as much as a finger is wide. On a box, its name or its text it counts only when it runs right there */
  meant(x, y, finger) {
    if (this.large) { const n = this.under(x, y, true); return { line: this.strands.near(x, y, finger ? 12 : 6), ground: !n || this.large.sum.open.has(n) }; }
    const meant = finger && !this.strands.thread && this.wished?.size && this.strands.near(x, y, 12, this.wished); if (meant) return { line: meant, ground: false };
    const n = this.under(x, y, true), near = this.strands.near(x, y, finger ? 22 : 12); if (!n) return { line: near, ground: true };
    const { x: X, y: Y, s } = this.cam, px = (x - X) / s, py = (y - Y) / s, on = !n.kids.length || this.standing(n).slice(0, -n.kids.length).some(([a, b, c, d]) => px >= a && px <= c && py >= b && py <= d && (d - b) * s >= 10);
    if (near && finger && !this.strands.thread && !this.told && this.closer(x, y)) return { line: null, ground: !on };
    return { line: near && on ? this.strands.near(x, y, finger ? 4 : 3) : near, ground: !on };
  }

  /** the pointer rests here, or nowhere (null): the line under it lights up, and the page is told which one it is */
  point(p) {
    if (this.pointing) { this.pointing.p = p; return; } this.pointing = { p }; requestAnimationFrame(() => {
      const { p } = this.pointing, S = this.strands; this.pointing = null; const t = p && this.world && !this.fly && !S.thread && !this.flag_at(p.x, p.y) ? this.meant(p.x, p.y, false).line : null, now = t?.line || null; if (now) this.pointed = p; if (now === (S.over || null)) return;
      S.over = now; S.along = t?.lines || []; this.c.style.cursor = now ? 'pointer' : ''; this.draw(true);  this.on.onOver?.(now && told(now), t ? t.beside.map(told) : [], t?.lines.length > 1);
    });
  }
  // ---- hands: one finger moves, two enlarge, a tap chooses, a second tap on the same box goes to it
  hands() {
    const c = this.c, F = this.fingers = new Map(); let finger = -Infinity; const at = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }; let way = 0, last = null, v = null; c.style.touchAction = 'none';
    c.addEventListener('pointerdown', e => { if (e.button) return; try { c.setPointerCapture(e.pointerId); } catch { /* that finger is gone already */ } this.settle(); F.set(e.pointerId, at(e)); this.glide = 0; this.web = null; if (F.size === 1) { way = 0; v = { x: 0, y: 0, t: e.timeStamp }; } else way = 99; });
    c.addEventListener('pointermove', e => {
      const a = F.get(e.pointerId); if (!a && e.pointerType === 'mouse' && this.world && e.timeStamp - finger > 1000) this.point(at(e)); if (!a || !this.world) return; const b = at(e), dx = b.x - a.x, dy = b.y - a.y;
      if (F.size === 1) { way += Math.hypot(dx, dy); if (way < 6) return; F.set(e.pointerId, b); const dt = Math.max(1, e.timeStamp - v.t); v = { x: .7 * dx / dt + .3 * v.x, y: .7 * dy / dt + .3 * v.y, t: e.timeStamp }; this.pan(dx, dy); return; }
      const o = [...F].find(([i]) => i !== e.pointerId)[1], d = Math.hypot(a.x - o.x, a.y - o.y), n = Math.hypot(b.x - o.x, b.y - o.y); F.set(e.pointerId, b); if (d > 5) this.zoom(n / d, (b.x + o.x) / 2, (b.y + o.y) / 2); this.pan(dx / 2, dy / 2);
    });
    for (const k of ['pointerdown', 'pointerup']) globalThis.addEventListener?.(k, e => { if (e.pointerType !== 'mouse') finger = e.timeStamp; }, true);      // after a tap some browsers send a mouse along that isn't there: nothing rests on the map then
    const up = e => {
      if (F.has(e.pointerId)) this.settle();
      const a = F.get(e.pointerId); F.delete(e.pointerId); if (!a || F.size || !this.world) return;
      if (way >= 6) { if (way < 99 && e.type === 'pointerup' && e.timeStamp - v.t < 60 && Math.hypot(v.x, v.y) > .25) this.slide(v.x, v.y); return; }
      if (e.type !== 'pointerup') return; this.untouched = false; this.tapped = { x: a.x, y: a.y, t: performance.now() };      // a panel that opens now takes a part of the map, and what one tapped stays under the finger
      if (this.on.onTap?.()) { clearTimeout(this.telling); last = null; return; }      // the page has used this tap up: it closed what lay over the map
      if (last?.gone && e.pointerType !== 'mouse' && e.timeStamp - last.t < 450 && Math.hypot(a.x - last.x, a.y - last.y) < 44) { const { n } = last; clearTimeout(this.telling); last = null; this.wished = null; this.select(n); this.go(n, 'back'); this.on.onOpen?.(n); return; }      // a slow double tap: the map is on its way already, so what lies under the finger by now isn't what was meant. 'back': it stays one step
      const mark = this.flag_at(a.x, a.y); if (mark) { clearTimeout(this.telling); last = null; this.strands.lift(null); const n = mark.home || mark; this.select(n); this.on.onSelect?.(n); return; }
      const web = this.page_at(a.x, a.y, e.pointerType !== 'mouse'); if (web) { clearTimeout(this.telling); last = null; if (web.url) { this.web = web.url; return; } this.strands.lift(null); this.tapped = null; this.select(web.to); this.on.onSelect?.(web.to); const wide = c.getBoundingClientRect().width; if (wide && Math.abs(wide - this.W) > 1) this.size(); this.go(web.to); return; } const spot = this.field_at(a.x, a.y), used = () => { if (!this.on.onField?.(spot.n, spot.field)) return false; clearTimeout(this.telling); last = null; return true; }; if (spot?.right && used()) return;      // a tick changes what it shows, and is no half of a double tap
      const { line: t, ground } = this.meant(a.x, a.y, e.pointerType !== 'mouse'), up = this.strands.thread;
      if (up && (t ? up.lines.includes(t.line) : ground)) { clearTimeout(this.telling); last = null; this.strands.lift(null); this.on.onLine?.(null, []); return; }      // once more on the lifted line, or beside everything: it is let go, and nothing else happens
      this.strands.lift(t); if (t) { clearTimeout(this.telling); last = null; this.wished = null; this.on.onLine?.(told(t.line), t.beside.map(told), t.lines.length > 1); return; } if (spot && !spot.right && used()) return; const n = this.under(a.x, a.y); if (!n) { this.select(null); this.on.onSelect?.(null); return; }
      // what the page shows for a box waits a moment: it could move or cover the box before the second tap of a double tap
      const again = last && last.n === n && e.timeStamp - last.t < 450; last = { n, t: e.timeStamp, x: a.x, y: a.y }; const first = last; clearTimeout(this.telling); if (n.home) { this.select(n.home); this.on.onSelect?.(n.home); return; }
      const near = e.pointerType !== 'mouse' && !again && this.closer(a.x, a.y); this.wished = null; const wished = near && new Map((this.strands.near(a.x, a.y, 22)?.beside || []).map(p => [p.key, p])), was = this.here?.path ?? null, at = [(a.x - this.cam.x) / this.cam.s, (a.y - this.cam.y) / this.cam.s]; this.select(near || n); if (again) { last = null; this.left = n.path; this.bare = e.pointerType !== 'mouse' && !!this.on.bare?.(); this.go(n); this.on.onOpen?.(n); return; }
      this.telling = setTimeout(() => { if (this.here !== (near || n)) return; if (!near) { this.on.onSelect?.(n); return; } if (F.size) return; this.left = was; this.bare = !!this.on.bare?.(); this.on.onNear(near); this.go(near, true, at); this.wished = wished; first.gone = true; }, 280);      // a finger that is on the map again moves it itself
    };
    // a page on the web opens in a tab of its own, which knows nothing of this one. In the click that follows the tap: there every browser allows it
    c.addEventListener('click', e => { const url = this.web; this.web = null; if (!url || e.detail > 1) return; const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.click(); });
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    // two fingers move the map, as they move a page; two that part, or the wheel with Ctrl or Cmd, enlarge it
    c.addEventListener('wheel', e => { if (!this.world) return; e.preventDefault(); const a = at(e), k = e.deltaMode === 1 ? 30 : e.deltaMode ? 400 : 1; if (!e.ctrlKey && !e.metaKey) { const on = e.shiftKey && !e.deltaX; this.pan(-(on ? e.deltaY : e.deltaX) * k, on ? 0 : -e.deltaY * k); this.point(null); return; } this.zoom(Math.exp(-Math.max(-240, Math.min(240, e.deltaY * k)) * (Math.abs(e.deltaY * k) < 50 ? .01 : .0022)), a.x, a.y); this.point(null); }, { passive: false });
    c.addEventListener('pointerleave', () => this.point(null));
    let pinch = 1;                                          // two fingers on the trackpad of a Mac: Safari tells it in events of its own
    c.addEventListener('gesturestart', e => { e.preventDefault(); pinch = e.scale; }); c.addEventListener('gesturechange', e => { e.preventDefault(); if (this.world && !F.size && e.scale > 0) { const a = at(e); this.zoom(e.scale / pinch, a.x, a.y); } pinch = e.scale; });
    c.tabIndex = 0; c.addEventListener('keydown', e => { if (!this.world || e.altKey || e.ctrlKey || e.metaKey) return; const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k) this.pan(...k); else if (e.key === '+' || e.key === '=') this.zoom(1.4); else if (e.key === '-') this.zoom(1 / 1.4); else if (e.key === '0') this.whole(); else if (e.key === 'Enter' && e.shiftKey) { const u = (this.here || this.around()).up || this.world.root; this.select(u); this.on.onSelect?.(u); this.go(u); } else if (e.key === 'Enter' && this.here) { this.go(this.here); this.on.onOpen?.(this.here); } else if (e.key === 'Escape' || e.key === 'Backspace') this.release(); else return; e.preventDefault(); });
  }
  slide(vx, vy) { const id = this.glide = Math.random(); let t = performance.now(); const f = n => { if (this.glide !== id) return; const dt = Math.min(40, n - t); t = n; vx *= .95 ** (dt / 16); vy *= .95 ** (dt / 16); this.pan(vx * dt, vy * dt); if (Math.hypot(vx, vy) > .02) requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
