// Forms that are like each other: each means what the rule says, and a long row or circle of them costs as much as it has forms. For tests/test_map.py
import assert from 'node:assert/strict'; import fs from 'node:fs';
const { read } = await import('../map/read.js'), { brings } = await import('../map/brings.js'), packed = JSON.parse(fs.readFileSync(new URL('../map/forms.json', import.meta.url), 'utf8'));
const world = D => read({ name: 'a', at: 'folder:a', start: '', left: [], wrong: [], subs: [], list: Object.keys(D).sort().map(path => ({ path, size: D[path].length })), text: async p => D[p] }, { forms: structuredClone(packed) });
const Forms = (await world({ 'about.toml': 'name = "a"\n' })).root.scope.forms.constructor;

// ---- the rule, written plainly and slowly: takes over everything of that form, and may change it. In a circle each takes over from the others, once around
const plainly = (F, n, seen = []) => {
  const d = F[n], up = d.like; if (!up || seen.includes(up) || !(up in F)) return d; const a = plainly(F, up, [...seen, n]), all = [...(a.must || []), ...(d.must || [])];
  const drop = d.drop || [], does = Object.fromEntries(Object.entries({ ...(drop.includes('does') ? {} : a.does), ...d.does }).filter(([x]) => !drop.includes('does.' + x)));
  return { ...a, ...d, ...((a.does || d.does) && { does }), fields: { ...a.fields, ...d.fields }, draw: { ...a.draw, ...d.draw }, must: all.filter((m, i) => all.indexOf(m) === i && !(d.drop || []).includes(m)) };
};
const same = F => { const was = JSON.stringify(F), made = new Forms({ all: Object.assign(Object.create(null), F), open: new Set(Object.keys(F)) }); for (const n in F) { const a = made.kinds[n], b = plainly(F, n); assert.deepEqual(structuredClone({ ...a, ...(a.fields && { fields: { ...a.fields } }), ...(a.draw && { draw: { ...a.draw } }), ...(a.does && { does: { ...a.does } }) }), b, `${n} of ${was}`); assert.deepEqual(Object.keys(a.fields || {}), Object.keys(b.fields || {})); } assert.equal(JSON.stringify(F), was, 'no form is changed by being read'); };
const K = d => ({ is: 'kind', ...d });
same({ a: K({ must: ['x', 'y'], fields: { x: { says: 'a' } } }), b: K({ like: 'a', drop: ['x'], must: ['z'] }), c: K({ like: 'b', must: ['x'], fields: { x: { says: 'c' } }, draw: { colour: '#111111' } }), d: K({ like: 'nobody', must: ['x', 'x'] }) });
same({ a: K({ like: 'a', must: ['x', 'x', 'y'], drop: ['y'] }) }); same({ a: K({ like: 'c', must: ['x'], drop: ['y'] }), b: K({ like: 'a', must: ['y'] }), c: K({ like: 'b', drop: ['x'], must: ['z', 'x'] }), d: K({ like: 'b' }) });
const WORDS = ['gone', 'made', 'length', 'constructor', 'toString', 'never heard of'];      // words of somebody's own, which mean nothing to the map
let s = 7; const r = n => (s = (s * 1103515245 + 12345) % 2147483648, Math.floor(s / 65536) % n), word = () => 'xyz'[r(3)];
for (let i = 0; i < 3000; i++) { const n = 1 + r(7), F = {}; for (let k = 0; k < n; k++) F[`k${k}`] = K({ says: `k${k}`, ...(r(8) && { like: `k${r(n + (r(5) ? 0 : 1))}` }), ...(r(2) && { must: [word(), word()] }), ...(!r(3) && { drop: [[word(), 'does', 'does.' + word()][r(3)], ...(r(2) ? [word()] : [])] }), ...(r(2) && { does: { [word()]: { flips: `${k}` } } }), ...(r(2) && { fields: { [word()]: { says: `${k}` } } }), ...(r(2) && { draw: { [word()]: k } }), ...(!r(4) && { [WORDS[r(WORDS.length)]]: [true, 'x', 0, ['x'], { x: 1 }][r(5)] }) }); same(F); }

// a word of somebody's own in a form stays what it is, whatever it is called, in one's own form and in one out of a library
for (const gone of ['"not here any more"', 'true', '["who"]', '{ x = 1 }']) for (const D of [{ 'forms/base.toml': 'is = "kind"\nsays = "x"\nmust = ["who"]\n', 'forms/pet.toml': `is = "kind"\nlike = "base"\nsays = "x"\nmust = ["y"]\ngone = ${gone}\n` }, { 'forms/base.toml': `is = "kind"\nsays = "x"\nmust = ["who"]\ngone = ${gone}\n`, 'forms/pet.toml': 'is = "kind"\nlike = "base"\nsays = "x"\nmust = ["y"]\n' }]) for (const lib of [false, true]) {
  const w = await world({ 'about.toml': 'name = "a"\n' + (lib ? '[uses]\nlib = "./lib"\n' : ''), ...(lib ? { 'lib/about.toml': 'gives = ["base", "pet"]\n', ...Object.fromEntries(Object.entries(D).map(([p, t]) => ['lib/' + p, t])) } : D) }), d = w.root.scope.forms.kinds.pet; assert.deepEqual([d.must, d.gone !== undefined], [['who', 'y'], true], gone);
}

// ---- the work, counted: how often a form is looked into while the map and the card of the library are made
async function work(n, circle) {
  const L = Array.from({ length: n }, (_, i) => `k${String(i).padStart(4, '0')}`), D = { 'about.toml': 'name = "a"\n[uses]\nlib = "./lib"\n', 'lib/about.toml': `gives = ${JSON.stringify(L)}\n` }; L.forEach((k, i) => { D[`lib/forms/${k}.toml`] = `is = "kind"\nsays = "x"\n${i || circle ? `like = "${L[(i || n) - 1]}"\n` : ''}`; });
  const w = await world(D), F = w.root.scope.forms; let looks = 0; const all = Object.create(null); for (const k in F.all) all[k] = new Proxy(F.all[k], { get: (o, x) => { looks++; return o[x]; } });
  assert.equal(w.wrong.filter(([, x]) => /is like itself in a circle/.test(x)).length, circle ? 1 : 0); const counted = new Forms(Object.create(F.words, { all: { value: all } })); assert(Object.keys(counted.kinds).length >= n);
  const told = brings([{ name: 'a', forms: counted, use: F.words.first.uses.get('lib'), nodes: w.nodes }]); assert.equal(told[0].words.length, n); return looks;
}
for (const circle of [false, true]) { const [a, b] = [await work(100, circle), await work(200, circle)]; assert(b < a * 2.3, `twice as many kinds ${circle ? 'in a circle' : 'in a row'}, and ${(b / a).toFixed(1)} times the work: ${a}, then ${b}`); }
console.log('ok');
