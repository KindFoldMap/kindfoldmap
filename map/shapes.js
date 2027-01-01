// What a box says beyond its name, as a small table; what a way of drawing gets to see of a box; and the painting of the marks it gives back.
// How a choice or a day is drawn stands nowhere in here: that comes from a library, through door.js.
const T = 13, H = 1.32, INK = '#16161a', GREY = '#4a4a55', GREEN = '#0b6b3a', SHARED = ['is', 'name', 'promise', 'order', 'draw', '_body'];
const table = v => v && typeof v === 'object' && !Array.isArray(v), told = v => v !== undefined && v !== null && v !== '' && v !== false && !(Array.isArray(v) && !v.length);
const plain = s => String(s).replace(/_/g, ' '), str = v => !told(v) ? '' : v === true ? 'yes' : Array.isArray(v) ? v.map(str).join(' · ') : table(v) ? Object.entries(v).map(([k, x]) => `${plain(k)}: ${str(x)}`).join(', ') : String(v);
const text = (m, s, x, y, w, o = {}) => { const px = o.px || T, L = s ? m.wrap(String(s), px, w, 400, o.bold) : []; return { k: 'text', x, y, w, px, L, h: L.length * px * H, ink: o.ink || INK, bold: !!o.bold }; };
const wide = (m, L, most, bold) => Math.min(most, Math.max(0, ...L.map(s => m.long(String(s), T, bold))) + 2);

/** the fields that a way of drawing shows, and which so don't stand in the text once more: those that [draw] names, of the box itself or, for what lies in it, of the box around it */
function shownBy(n) {
  const names = d => Object.entries(d || {}).filter(([k]) => k !== 'shape').flatMap(([, v]) => v).filter(v => typeof v === 'string'), up = n.up;
  return [...(n.shape && !n.plain ? names(n.draw) : []), ...(n.concept && up?.shape && !up.plain && !up.draw.of ? [...names(up.draw), ...names(n.draw)] : [])].filter(k => k in (n.data || {}));
}
const known = n => new Set([...SHARED, ...shownBy(n), n.data?.promise === undefined && 'says']), broken = v => typeof v === 'string' ? v.includes('\n') : v && typeof v === 'object' ? Object.values(v).some(broken) : false;
/** the short ones stand as facts; a text with lines of its own is shown as it was written */
const short = n => { const no = known(n); return n.concept ? Object.entries(n.data || {}).filter(([k, v]) => !no.has(k) && told(v) && !broken(v)) : []; };
export const loose = n => { const no = known(n); return Object.entries(n.data || {}).filter(([k, v]) => !no.has(k) && told(v) && broken(v)); };
export const factsKey = n => shownBy(n).join();
/** what a way of drawing gets to see: the box, the concepts inside with the room they need, and what hangs together among them. No path, no file, no address */
export function seenBy(n, inside) {
  const at = new Map(inside.map((k, i) => [k, i])), data = n => { const { _body, ...d } = n.data || {}; return d; };
  // what the box's links point at, wherever it lies: its name, its sentence and the folder it lies in
  const away = {}; let to = 0; if (n.links.some(l => !l.found)) for (const l of n.links) if (!l.found) (away[l.name] ??= []).push({ to: to++, name: l.to.name, says: l.to.says || '', kind: l.to.kind, where: l.to.up ? l.to.up.name : '', data: l.to.concept ? data(l.to) : {}, draw: { ...l.to.draw } });
  return { name: n.name, says: n.says || '', data: data(n), draw: { ...n.draw }, away, away_n: to, inside: inside.map((k, i) => { const rest = k.more ? k.h - k.head.h : 0; return { i, name: k.name, says: k.says || '', data: data(k), draw: { ...k.draw }, w: k.w, h: k.h, rest, need: rest ? k.w : 1 }; }),
    links: inside.flatMap((k, i) => k.links.filter(l => at.has(l.to)).map(l => ({ from: i, to: at.get(l.to), name: l.name, says: l.says || '', colour: l.colour, dashed: !!l.dashed }))) };
}
/** each fact with its label beside it; a list of tables as a table; what points at another concept says that one's name */
export function facts(m, n) {
  const F = short(n); if (!F.length) return null; const name = (k, v) => { const l = n.links.find(l => l.name === k && l.written === v); return l ? l.to.name + (l.there ? ` / ${l.there.replace(/[_-]/g, ' ')}` : '') : str(v); }, size = F.reduce((s, [, v]) => s + str(v).length, 0), most = Math.max(330, Math.min(900, Math.sqrt(size * T * T * 1.6)));
  const left = wide(m, F.map(([k]) => plain(k)), 150, true) + 12, marks = []; let y = 0, W = 0;
  for (const [k, v] of F) {
    const label = text(m, plain(k), 0, y, left - 12, { bold: true, ink: GREY }); marks.push(label); let h = label.h;
    if (Array.isArray(v) && v.every(table)) {
      const keys = [...new Set(v.flatMap(x => Object.keys(x)))], C = []; let x = left; for (const c of keys) { const w = wide(m, [plain(c), ...v.map(r => str(r[c]))], Math.max(130, most / keys.length), false) + 6; C.push([c, x, w]); x += w + 14; }
      for (const [c, x, w] of C) marks.push(text(m, plain(c), x, y, w, { ink: GREY })); h = T * H + 3; for (const r of v) { const L = C.map(([c, x, w]) => text(m, str(r[c]), x, y + h, w)); marks.push(...L); h += Math.max(T * H, ...L.map(q => q.h)) + 3; } W = Math.max(W, x - 14);
    } else { const t = text(m, Array.isArray(v) ? v.map(x => name(k, x)).join(' · ') : name(k, v), left, y, most); marks.push(t); h = Math.max(h, t.h); W = Math.max(W, left + Math.max(0, ...t.L.map(s => m.long(s, T)))); }
    y += h + 5;
  }
  return { w: W, h: y - 5, marks };
}

/** draws marks: x, y is where their corner lies on the screen, s how large; tint gives a paler colour of the box's own. data: what the box says that they stand in */
export function paint(m, marks, x, y, s, ink, data = {}) {
  const g = m.g; for (let q of marks) {
    if (q.shows) q = { ...q, on: told(Object.hasOwn(data, q.shows) ? data[q.shows] : undefined) };      // the box itself says whether it is set, not the program that draws it
    const X = x + q.x * s, Y = y + q.y * s; if (q.k !== 'line' && (Y > m.H || X > m.W)) continue;
    if (q.k === 'text') {
      const f = q.px * s; if (Y + q.h * s < 0 || X + q.w * s < 0 || f < .6) continue; g.fillStyle = f < 3 ? m.tint(ink, .5) : q.ink; if (f >= 3) { g.textAlign = 'left'; g.textBaseline = 'middle'; }
      q.L.forEach((l, i) => { const t = Y + (i + .5) * f * H; if (t < -f || t > m.H + f) return; if (f < 3) g.fillRect(X, t - f * .25, m.long(l, f, q.bold), f * .5); else m.write(l, X, t, f, q.bold); });
    } else if (q.k === 'tick') {
      const a = q.s * s; if (a < 1.5) continue; g.lineWidth = Math.max(.6, a * .11); g.strokeStyle = q.on ? GREEN : GREY; g.fillStyle = q.on ? GREEN : '#fff'; g.fillRect(X, Y, a, a); g.strokeRect(X, Y, a, a);
      if (q.on && a > 4) { g.strokeStyle = '#fff'; g.lineWidth = a * .15; g.beginPath(); g.moveTo(X + a * .2, Y + a * .52); g.lineTo(X + a * .42, Y + a * .74); g.lineTo(X + a * .8, Y + a * .26); g.stroke(); }
    } else if (q.k === 'line') {
      const a = x + q.x2 * s, b = y + q.y2 * s, w = Math.max(.5, q.thick * s), t = Math.atan2(b - Y, a - X), z = q.arrow ? Math.max(w * 3.2, 6 * s) : 0; g.strokeStyle = g.fillStyle = q.ink || ink; g.lineWidth = w; if (q.dashed) g.setLineDash([5 * s, 4 * s]);
      g.beginPath(); g.moveTo(X, Y); g.lineTo(a - Math.cos(t) * z * .8, b - Math.sin(t) * z * .8); g.stroke(); g.setLineDash([]); if (z > 1.5) { g.beginPath(); g.moveTo(a, b); g.lineTo(a - Math.cos(t - .45) * z, b - Math.sin(t - .45) * z); g.lineTo(a - Math.cos(t + .45) * z, b - Math.sin(t + .45) * z); g.closePath(); g.fill(); }
    } else if (q.k === 'dot') { g.fillStyle = q.ink || ink; g.beginPath(); g.arc(X, Y, Math.max(.7, q.r * s), 0, 7); g.fill(); }
    else {
      const w = Math.max(.4, q.w * s), h = Math.max(.4, q.h * s); if (X + w < 0 || Y + h < 0) continue; g.beginPath(); if (q.round && g.roundRect && h > 8) g.roundRect(X, Y, w, h, q.round * s); else g.rect(X, Y, w, h);
      if (q.fill !== undefined) { g.fillStyle = q.fill === 'ink' ? ink : q.fill === 'white' ? '#fff' : m.tint(ink, q.fill); g.fill(); } if (q.line) { g.strokeStyle = q.line; g.lineWidth = Math.max(.4, q.thick * s); g.stroke(); }
    }
  }
}
