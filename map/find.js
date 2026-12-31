// Patterns come from forms, and forms from anywhere: one that never ends must not stop the page. So they run beside it, one second each; then that one is stopped and named.
//   [[text, …], …] → for each text its finds: [{at, end, groups}]
export function find(source, texts) { const rx = new RegExp(source, 'gm'); return texts.map(t => [...t.matchAll(rx)].map(m => ({ at: m.index, end: m.index + m[0].length, groups: { ...m.groups } }))); }
const inside = typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope;
if (inside) { onmessage = e => { let o; try { o = { found: find(...e.data) }; } catch (x) { o = { wrong: 'can’t be read here' }; } postMessage(o); }; postMessage('ready'); }

/** seek(source, texts) → Promise; end() when nothing more is looked for */
export function finder(limit = 1000) {
  if (typeof Worker === 'undefined') return { seek: async (s, t) => { try { return find(s, t); } catch { throw new Error('can’t be read here'); } }, end() { } };      // in the tests
  let w = null;
  const start = () => w ??= new Promise((yes, no) => {
    const k = new Worker(new URL('find.js', import.meta.url), { type: 'module' }), late = setTimeout(() => { k.terminate(); no(new Error('could not be tried here')); }, 15000);
    k.onmessage = () => { clearTimeout(late); yes(k); }; k.onerror = () => { clearTimeout(late); k.terminate(); no(new Error('could not be tried here')); };
  });
  return {
    async seek(source, texts) {
      const k = await start();
      return new Promise((yes, no) => {
        const stop = why => { clearTimeout(late); k.terminate(); w = null; no(new Error(why)); }, late = setTimeout(() => stop('takes too long: it was stopped after a second'), limit);
        k.onmessage = e => { clearTimeout(late); e.data.wrong ? no(new Error(e.data.wrong)) : yes(e.data.found); }; k.onerror = () => stop('can’t be read here'); k.postMessage([source, texts]);
      });
    },
    end() { w?.then(k => k.terminate(), () => { }); w = null; }
  };
}
