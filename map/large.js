// Only the large parts: each stands where it stands, drawn empty, and between them run a few thick lines with their number, so that one sees what hangs on what without tapping anything.
// A choice of the person (app.js), on one depth of the folders: which those are, what is counted, and where the lines and their words lie. Draws on the sheet of draw.js.
import { beside, language } from './code.js';
import { fileOf, folder, isTest } from './between.js';
export const MOST = 10, NARROW = 6;                          // so many lines at most, and on a phone: more would lie on each other
const THIN = 15;                                          // a line that stands for fifteen times fewer files than the thickest waits in the list
const OPEN = .8;                                          // a folder that holds so much of the whole says nothing as one box: what lies in it are the parts
const LEAST = 5;                                          // where no part has even so many files that use another, such a picture says nothing
const SORTS = [['imports', f => language(f)], ['mentions', f => /\.(md|mdx|markdown)$/i.test(f)]];
const counts = (n, of) => n.file && !folder(n) && !n.ghost && !n.path.includes('#') && of(n.file) && !isTest(n.file) && !beside(n.file);
const each = function* (n) { yield n; for (const k of n.kids) yield* each(k); };
/** the parts there are, by the names of the files alone */
function split(root, of) {
  const size = new Map(); for (const n of each(root)) if (counts(n, of)) for (let x = n; x; x = x.up) size.set(x, (size.get(x) || 0) + 1);
  const all = size.get(root) || 0, open = new Set([root]); for (let h = root; h;) { const k = h.kids.find(k => folder(k) && (size.get(k) || 0) > all * OPEN); if (k && k.kids.some(folder)) open.add(k); h = k && open.has(k) ? k : null; }
  const list = new Map(); for (const h of open) for (const k of h.kids) if (folder(k) && !k.ghost && !open.has(k)) list.set(k, { n: k, all: size.get(k) || 0 }); return { all, open, list };
}
/** before anything is read: could there be something to show? How many files will be counted, or 0 */
export function hopes(root) { const { all, list } = split(root, SORTS[0][1]); const L = [...list.values()]; return L.some(p => p.all >= LEAST) && L.filter(p => p.all).length > 1 ? all : 0; }
/** does the row above the map stand there? found: what hopes() and large() gave, {hope, got}, got undefined while files are read and null where there is nothing; on: the picture is shown; away: it isn't there now, and finding something doesn't bring it by itself */
export const row_stands = ({ hope, got }, on, away) => !!on || !!hope && got !== null && !away;
/** the same row through the life of one repository. Where it went, or never stood, two things bring it: somebody goes into a box or to the whole map, because that leaves it its strip, or somebody asks for the picture. Once the picture was shown, the row stays with its button, until further reading finds nothing any more */
export class Row {
  away = null; shown = null;      // the repository where it isn't there, and the one whose picture was shown
  stands(at, sum, on) {
    if (on) { this.shown = at; this.away = null; } else if (sum.got === null) { this.away = at; this.shown = null; } else if (!sum.hope && this.shown !== at) this.away = at;
    return row_stands({ hope: sum.hope || this.shown === at, got: sum.got }, on, this.away === at);
  }
  /** somebody goes there. true: there is, or there can be, something to show by now. high: how high the map is, covered: so much of it lies under an open card. Where the card leaves little, as on a phone held sideways, the row waits for a later time, or nothing would be left for the box one goes to. With no card it never waits, however low the map is */
  jump(at, sum, high = 0, covered = 0) { if (this.away !== at || !sum.hope || sum.got === null || covered && high - covered < 200) return false; this.away = null; return true; }
}
/** {sort, open, list, ties}: open: the folders whose inside is shown; list: the parts, [{n, all}], all: its files without tests, translations and examples; ties: [{a, b, link, files, tests, count}], the thickest first; tests are counted apart; tested: the same where nothing but tests uses the other part. null: no part here uses another one with so many files that it says something */
export function large(root) {
  for (const [sort, of] of SORTS) {
    const { open, list } = split(root, of);
    const part = n => { while (n && !list.has(n)) n = n.up; return n; }, by = new Map(); for (const n of each(root)) for (const l of n.links) {
      if (l.name !== sort || n.ghost || l.to.ghost) continue; const f = fileOf(n); if (!of(f) || !isTest(f) && beside(f)) continue; const a = part(n), b = part(l.to); if (!a || !b || a === b) continue;
      const k = a.path + '\n' + b.path; let o = by.get(k); if (!o) by.set(k, o = { a: list.get(a), b: list.get(b), link: l, set: new Set(), sets: new Set(), count: 0 }); (isTest(f) ? o.sets : o.set).add(f); o.count++;
    }
    const found = [...by.values()].map(({ set, sets, ...o }) => ({ ...o, files: set.size, tests: sets.size })), ties = found.filter(o => o.files).sort((p, q) => q.files - p.files || (p.a.n.path + p.b.n.path < q.a.n.path + q.b.n.path ? -1 : 1)); if (ties.length && ties[0].files >= LEAST) return { sort, open, list: [...list.values()], ties, tested: found.filter(o => !o.files) };
  } return null;
}
const U = [.2, .35, .5, .65, .8], V = [.3, .5, .7, .85], BOW = [-.45, -.25, -.1, .1, .25, .45], STEPS = 20, HIGH = 18, CELL = 3, NEVER = 1e4, TRIES = 2500, CLOSE = 4, HIDES = 20, SHORT = 8, BARE = 24, TANGLED = 28;      // what it costs to stand close to other words, to hide its own arrow, to say only the number, and to say nothing; a line that would cost more lies so much on others that nobody could follow it
const inside = (x, y, b, e = 0) => x > b.x - e && x < b.x + b.w + e && y > b.y - e && y < b.y + b.h + e, meet = (p, q, e = 0) => p.x < q.x + q.w + e && q.x < p.x + p.w + e && p.y < q.y + q.h + e && q.y < p.y + p.h + e;
/** does this way pass over one of these? Looked at every two points: between the few places where the cost is reckoned a whole corner of a name would fit */
function crosses({ from: p, bend: q, to: z }, B) { const n = Math.ceil((Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(z[0] - q[0], z[1] - q[1])) / 2); for (let i = 0; i <= n; i++) { const t = i / n, x = (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * q[0] + t * t * z[0], y = (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * q[1] + t * t * z[1]; if (B.some(b => inside(x, y, b, 2))) return true; } return false; }
/** where each line lies, in points as the whole map stands on the screen. L: [{a, b, w}], the thickest first, for they choose first; a and b boxes {x, y, w, h}, w: how wide its words may be, the longest first; names: what must never be covered; all: every part.
    Gives for each {from, bend, to, way, tag}, or null where there is no way but over a name, or only a tangled one. tag: {x, y, w, h, i}, i: which of the words; null: there is no free place for any, and the line goes without */
export function route(L, names, all, W, H) {
  const wide = Math.ceil(W / CELL) + 1, high = Math.ceil(H / CELL) + 1, field = () => new Float32Array(wide * high), at = (x, y) => Math.floor(y / CELL) * wide + Math.floor(x / CELL);      // what it costs to pass each place: looked up, not reckoned anew for every try
  const fill = (F, b, e, v) => { for (let j = Math.max(0, Math.floor((b.y - e) / CELL)); j < high && j * CELL < b.y + b.h + e; j++) for (let i = Math.max(0, Math.floor((b.x - e) / CELL)); i < wide && i * CELL < b.x + b.w + e; i++) F[j * wide + i] += v; };
  const cost = field(), lines = field(), tags = []; for (const h of names) fill(cost, h, 2, NEVER); for (const z of all) fill(cost, z, 0, 1.5);
  const words = (way, w) => { let best = null; for (let i = 3; i <= STEPS - 3; i++) { const [x, y] = way[i], t = { x: x - w / 2, y: y - HIGH / 2, w, h: HIGH }; if (t.x < 2 || t.y < 2 || t.x + w > W - 2 || t.y + HIGH > H - 2 || names.some(h => meet(t, h, 1)) || tags.some(h => meet(t, h, 3))) continue; let c = Math.abs(i - STEPS / 2) * .4; for (let u = 0; u <= 4; u++) for (const v of [.1, .5, .9]) c += lines[at(t.x + w * u / 4, t.y + HIGH * v)] * 1.5; if (tags.some(h => meet(t, h, 14))) c += CLOSE; if (inside(...way[STEPS], t, 9)) c += HIDES; if (inside(...way[0], t, 5)) c += CLOSE; if (!best || c < best.c) best = { c, t }; } return best; };
  return L.map(({ a, b, w }) => {
    const own = z => { const F = new Set(); for (let y = z.y; y < z.y + z.h; y += CELL) for (let x = z.x; x < z.x + z.w; x += CELL) F.add(at(x, y)); return F; }, free = new Set([...own(a), ...own(b)]), spots = b => U.flatMap(u => V.map(v => [b.x + b.w * u, b.y + b.h * v])), some = [];
    for (const p of spots(a)) for (const z of spots(b)) { const dx = z[0] - p[0], dy = z[1] - p[1], l = Math.hypot(dx, dy); if (l < 24) continue; for (const k of BOW) {
      const q = [(p[0] + z[0]) / 2 - dy * k, (p[1] + z[1]) / 2 + dx * k]; let c = Math.abs(l - 120) / 50 + Math.abs(k) * 2; for (let i = 0; i <= STEPS && c < NEVER; i++) { const t = i / STEPS, x = (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * q[0] + t * t * z[0], y = (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * q[1] + t * t * z[1]; if (x < 4 || y < 4 || x > W - 4 || y > H - 4) { c = NEVER; break; } const o = at(x, y); c += cost[o] - (free.has(o) ? 1.5 : 0) + lines[o] * (i < 2 || i > STEPS - 2 ? 4 : 1); }
      if (c < NEVER) some.push({ c, from: p, bend: q, to: z });
    } }
    some.sort((p, q) => p.c - q.c); let best = null; for (const r of some.slice(0, TRIES)) { if (best && r.c >= best.c) break; if (crosses(r, names)) continue; const way = Array.from({ length: STEPS + 1 }, (_, i) => { const t = i / STEPS; return [0, 1].map(j => (1 - t) ** 2 * r.from[j] + 2 * t * (1 - t) * r.bend[j] + t * t * r.to[j]); }), none = { c: r.c + BARE, t: null }, t = w.reduce((t, x, i) => { if (t) return t; const o = words(way, x); return o && { c: o.c + i * SHORT, t: { ...o.t, i } }; }, null) || none; if (!best || r.c + t.c < best.c) best = { c: r.c + t.c, from: r.from, bend: r.bend, to: r.to, way, tag: t.t }; }
    if (!best || best.c > TANGLED) return null; if (best.tag) { tags.push(best.tag); fill(cost, best.tag, 4, 6); } for (const [x, y] of best.way) fill(lines, { x: x - 6, y: y - 6, w: 12, h: 12 }, 0, 1); for (const [x, y] of [best.from, best.to]) fill(lines, { x: x - 11, y: y - 11, w: 22, h: 22 }, 0, 4); return { from: best.from, bend: best.bend, to: best.to, way: best.way, tag: best.tag };
  });
}
const INK = '#1f5fbf', NAME = [6, 10, 30];                     // the size of a name: at least, if its box is too narrow for more; else at least; at most
export class Large {
  constructor(map, sum) { this.map = map; this.sum = sum; this.parts = new Map(sum.list.map(p => [p.n, p])); this.lifted = null; this.L = []; }
  /** everything is measured as the whole map stands on the screen, and grows with it like every box: zooming is distance */
  lay() {
    const m = this.map, at = `${m.window} ${m.stands_at}`; if (at === this.at) return; this.at = at; const { s } = m.all(); this.s = s; this.narrow = (m.window || m.W) < 600;      // a panel that opens beside the map moves no line
    const r = m.world.root, box = n => ({ x: (n.X - r.X) * s, y: (n.Y - r.Y) * s, w: n.bw * s, h: n.bh * s }), names = [];
    for (const p of this.sum.list) { const b = p.box = box(p.n), px = Math.max(NAME[1], Math.min(NAME[2], p.n.head.px * p.n.z * s)), one = m.long(p.n.name, 1, true), fit = Math.min(px, (b.w - 7) / one, b.h / 1.3); p.px = fit >= NAME[0] ? fit : 0; if (p.px) names.push({ x: b.x, y: b.y, w: one * p.px + 10, h: p.px * 1.3 + 3 }); }
    for (const n of this.sum.open) { const b = box(n); names.push({ x: b.x, y: b.y, w: b.w, h: (n.head.h + n.head.m) * n.z * s }); }
    const L = this.sum.ties.filter(t => t.a.px && t.b.px && t.files * THIN >= this.sum.ties[0].files).slice(0, this.narrow ? NARROW : MOST), R = route(L.map(t => ({ a: t.a.box, b: t.b.box, w: this.words(t).map(x => m.long(x, 12, true) + 10) })), names, this.sum.list.map(p => p.box), r.bw * s, r.bh * s);
    this.L = L.map((t, i) => R[i] && { ...R[i], a: t.a.n, b: t.b.n, all: t.a.all, link: t.link, count: t.count, sum: true, sort: this.sum.sort, files: t.files, tests: t.tests, large: true }).filter(Boolean); this.lifted = null; m.on.onLaid?.();
  }
  /** the number with its word; where there is no room for both, and on a phone, the number: the sentence above the map says what it counts */
  words(t) { const n = t.files.toLocaleString('en'); return this.narrow ? [n] : [`${n} ${t.files === 1 ? 'file' : 'files'}`, n]; }
  /** a part, empty but for its name. Gives false where the box is no part */
  one(n, r, g, ink) {
    const p = this.parts.get(n); if (!p) return false; this.lay(); const m = this.map, k = m.cam.s / this.s, px = p.px * k; g.fillStyle = m.tint(ink, .93); g.beginPath(); const R = Math.min(8, Math.min(r.w, r.h) * .12); if (g.roundRect) g.roundRect(r.x, r.y, r.w, r.h, R); else g.rect(r.x, r.y, r.w, r.h); g.fill(); g.strokeStyle = ink; g.lineWidth = Math.min(2, Math.min(r.w, r.h) * .05); g.stroke();
    if (px > 2) { g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = ink; m.write(n.name, r.x + 5 * k, r.y + 3 * k + px * .65, px, true); } return true;
  }
  paint(g) {
    this.lay(); const m = this.map, r = m.world.root, k = m.cam.s / this.s, X = m.cam.x + r.X * m.cam.s, Y = m.cam.y + r.Y * m.cam.s, d = m.d, here = this.parts.has(m.here) ? m.here : null, top = this.lifted?.line || m.strands.over, pale = p => top ? p !== top : here && p.a !== here && p.b !== here; g.setTransform(d * k, 0, 0, d * k, d * X, d * Y); g.lineCap = 'butt'; g.setLineDash([]);
    const L = [...this.L].reverse().sort((p, q) => pale(q) - pale(p)), wide = p => 1.5 + Math.log2(p.files) * .8; for (const p of L) {
      const [a, q, b] = [p.from, p.bend, p.to], w = wide(p), t = Math.atan2(b[1] - q[1], b[0] - q[0]), h = (8 + w) * 1.2; g.globalAlpha = pale(p) ? .22 : 1;
      for (const [c, W] of [['#fff', w + 4], [INK, w]]) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...q, b[0] - Math.cos(t) * h * .7, b[1] - Math.sin(t) * h * .7); g.stroke(); } g.fillStyle = INK; g.beginPath(); g.arc(...a, w * .9 + 1.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(...b); for (const e of [-.45, .45]) g.lineTo(b[0] - Math.cos(t + e) * h, b[1] - Math.sin(t + e) * h); g.closePath(); g.fill();
    }
    g.setTransform(d, 0, 0, d, 0, 0); for (const p of L) { if (!p.tag) continue; const t = p.tag, x = X + t.x * k, y = Y + t.y * k, w = t.w * k, h = t.h * k; g.globalAlpha = pale(p) ? .22 : 1; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, h / 2); else g.rect(x, y, w, h); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5 * k; g.stroke(); g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; m.write(this.words(p)[t.i], x + 5 * k, y + h * .53, 12 * k, true, false, g); } g.globalAlpha = 1;
  }
  /** the line at this place of the screen, at most r away, in the form strands.near gives it */
  near(x, y, r) {
    const m = this.map, k = m.cam.s / (this.s || 1), o = m.world.root, X = (x - m.cam.x - o.X * m.cam.s) / k, Y = (y - m.cam.y - o.Y * m.cam.s) / k, far = r / k; let best = null;
    for (const p of this.L) { let f = p.tag && inside(X, Y, p.tag) ? -1 : Infinity; for (let i = 1; i < p.way.length; i++) { const [a, b] = [p.way[i - 1], p.way[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy || 1))); f = Math.min(f, Math.hypot(a[0] + dx * t - X, a[1] + dy * t - Y)); } if (f <= far && (!best || f < best.f)) best = { p, f }; }
    return best && { lines: [best.p], line: best.p, beside: [best.p] };
  }
}
