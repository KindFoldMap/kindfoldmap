// The same boxes as a list of folders beside the map: one opens a level without moving the map, sees what lies beside a box, and goes there with a tap or with the arrow keys.
//   The map and the list always mean the same box. A repository inside stands out, and says whether it is open.
import { home } from './strands.js';
const NS = 'http://www.w3.org/2000/svg', MOST = 400;
/** a small picture out of lines: it looks the same on every machine, which a sign of a font doesn't */
export function icon(d, size = 18) { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); for (const [k, v] of Object.entries({ viewBox: '0 0 18 18', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) s.setAttribute(k, v); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; }
export const DRAWN = {
  tree: 'M3 3.5h5M6 8.5h8M6 13.5h8M3.6 3.5v10H6M3.6 8.5H6', fill: 'M2.5 6.5v-4h4M11.5 2.5h4v4M15.5 11.5v4h-4M6.5 15.5h-4v-4M6.5 6.5h5v5h-5z', out: 'M2.5 2.5h13v13h-13zM9 12.5V6M6.2 8.6 9 5.8l2.8 2.8', before: 'M11 4 6 9l5 5', after: 'm7 4 5 5-5 5', twist: 'm7 5 4.5 4L7 13', away: 'M10.5 3H15v4.5M15 3 8.5 9.5M13 10.5V15H3V5h4.5', back: 'M8 4 3 9l5 5M3 9h12', forth: 'm10 4 5 5-5 5M15 9H3', remark: 'M3 3.5h12v8.5H9L5.5 15v-3H3z', minus: 'M3.5 9h11', plus: 'M3.5 9h11M9 3.5v11', whole: 'M2.5 2.5h13v13h-13zM5.5 5.5h3v3h-3zM10.5 10.5h2v2h-2z', books: 'M3 3v12M6.5 3v12M10 3.5l4.5 11M2 15.5h14'
};
/** what lies beside a box, in the order of the map, itself among them */
export const beside = n => n.up ? n.up.kids.filter(k => !k.ghost) : [n];

/** the page on GitHub that shows this box: its folder, or its file */
export function page_of(n, world) {
  const u = home(n), at = u?.sub ? u.sub.open?.at || '' : world.files.at || '', pre = u?.sub ? u.path : ''; if (!u && world.files.owner) return n.up ? null : `https://github.com/${world.files.owner}`;
  const m = /^github:([\w-]+\/[\w.-]+?)(?:@([0-9a-f]{40})|\/tree\/(.+))?$/.exec(at), repo = m?.[1] || (u?.sub?.repo ?? world.reader?.repos?.find(r => r.path === pre)?.repo); if (!repo) return null;
  let f = n; while (f && f.dir === undefined && !f.file && f.kind !== 'file' && f !== u) f = f.up; const whole = !f || f === u || !f.up, p = whole ? '' : (f.dir ?? f.file ?? f.path).slice(pre ? pre.length + 1 : 0), rev = m?.[2] || (m?.[3] && decodeURIComponent(m[3])) || (u?.sub && /^[0-9a-f]{40}$/.test(u.sub.id) ? u.sub.id : 'HEAD');
  return `https://github.com/${repo}${p || rev !== 'HEAD' ? `/${whole || f.dir !== undefined ? 'tree' : 'blob'}/${[...rev.split('/'), ...p.split('/')].filter(Boolean).map(encodeURIComponent).join('/')}` : ''}`;
}

/** {node, show(world), here(box or null)}. pick(n): somebody wants to go there; door(n): what stands at the end of the row of a repository, or null; changed(n): 'edit', 'add', 'move', 'remove', 'note' or nothing */
export function tree({ el, pick, door = () => null, changed = () => null, colour }) {
  const node = el('div', { className: 'tree' }), open = new Set(['']), rows = new Map(); let world = null, now = null; node.setAttribute('role', 'tree'); node.ariaLabel = 'The folders, as a list';
  const kids = n => n.kids.filter(k => !k.ghost);
  function row(n, deep) {
    const K = kids(n).length, is = open.has(n.path), other = home(n) === n && n.up, mark = changed(n), e = el('div', { className: 'leaf' + (other ? ' repo' : '') + (n === now ? ' here' : ''), style: { '--deep': String(deep) } });
    e.setAttribute('role', 'treeitem'); e.setAttribute('aria-level', String(deep + 1)); e.setAttribute('aria-selected', String(n === now)); if (K) e.setAttribute('aria-expanded', String(is)); e.tabIndex = n === (now || world.root) ? 0 : -1;
    const t = K ? el('button', { className: 'twist' + (is ? ' down' : ''), tabIndex: -1, ariaLabel: is ? 'Close this level' : 'Open this level', on: x => { x.stopPropagation(); turn(n, !is); } }, icon(DRAWN.twist, 16)) : el('span', { className: 'twist' });
    e.append(t, el('span', { className: 'dot', style: { '--l': colour(n.ink) } }), el('span', { className: 'word', title: n.path || n.name, textContent: n.name }), ...[mark && el('span', { className: 'did ' + mark, textContent: { edit: 'changed', add: 'new', move: 'moved', remove: 'goes', note: 'remark' }[mark] || '' }), door(n)].filter(Boolean));
    e.addEventListener('click', () => pick(n)); rows.set(n, e); return e;
  }
  function lay() {
    if (!world) return; const top = node.scrollTop; rows.clear(); const L = [];
    const walk = (n, d) => { L.push(row(n, d)); if (!open.has(n.path)) return; const K = kids(n); for (const k of K.slice(0, MOST)) walk(k, d + 1); if (K.length > MOST) L.push(el('div', { className: 'leaf', style: { '--deep': String(d + 1) } }, el('small', { textContent: `… ${K.length - MOST} more on the map` }))); };
    walk(world.root, 0); node.replaceChildren(...L); node.scrollTop = top;
  }
  function turn(n, on) { on ? open.add(n.path) : open.delete(n.path); const f = node.contains(document.activeElement); lay(); if (f) rows.get(now)?.focus({ preventScroll: true }); }
  function here(n, look = true) { now = n; for (let u = n?.up; u; u = u.up) open.add(u.path); lay(); if (look && n) rows.get(n)?.scrollIntoView({ block: 'nearest' }); }
  node.addEventListener('keydown', e => {
    const n = now || world?.root; if (!n) return; const L = [...rows.keys()], i = L.indexOf(n), K = kids(n), go = m => { if (m) { pick(m); rows.get(m)?.focus({ preventScroll: true }); } };
    if (e.key === 'ArrowDown') go(L[i + 1]); else if (e.key === 'ArrowUp') go(L[i - 1]); else if (e.key === 'ArrowRight') { if (!K.length) return; open.has(n.path) ? go(K[0]) : turn(n, true); } else if (e.key === 'ArrowLeft') { open.has(n.path) && K.length ? turn(n, false) : go(n.up); } else if (e.key === 'Home') go(L[0]); else if (e.key === 'End') go(L.at(-1)); else return; e.preventDefault(); e.stopPropagation();
  });
  return { node, lay, here, show(w) { world = w; const by = new Map(w.nodes.map(n => [n.path, n])); now = now && by.get(now.path) || null; lay(); } };
}
