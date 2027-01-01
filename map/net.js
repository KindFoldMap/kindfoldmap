// Every download of the page goes through here, so that none can hold the map for ever: on a phone a connection can fall silent without an error.
/** fetch, with the whole answer at hand. When nothing at all arrives for `quiet` milliseconds it is given up; a slow answer that still moves may take its time */
export async function got(url, options = {}, quiet = 8000) {
  const stop = new AbortController(); let timer; const wait = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), quiet); };
  try {
    wait(); const r = await fetch(url, { ...options, signal: stop.signal }), parts = []; let n = 0;
    if (r.body?.getReader) { const read = r.body.getReader(); for (;;) { wait(); const { done, value } = await read.read(); if (done) break; parts.push(value); n += value.length; } }
    else { wait(); const b = new Uint8Array(await r.arrayBuffer()); parts.push(b); n = b.length; }
    const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
    return new Response([101, 204, 205, 304].includes(r.status) ? null : all, { status: r.status || 200, headers: r.headers });
  } finally { clearTimeout(timer); }
}

/** a part of this page is no longer where it was */
export const RENEWED = 'KindFoldMap has been renewed since you opened this page. Please reload it.';

let silent = false;                                         // GitHub's host for files gave no answer in time: from then on its copy is asked first
/** a public file at an exact commit, asked for up to four times: when GitHub is silent, the copy at jsDelivr is asked next, over a connection of its own. A branch has no copy that is surely new, so it is asked for twice. The last answer, or null when none came. alone: nobody but GitHub may hear of it, so the copy is never asked */
export async function publicFile(repo, version, path, quiet = 5000, alone = false) {
  const way = p => p.split('/').map(encodeURIComponent).join('/'), calm = { credentials: 'omit', referrerPolicy: 'no-referrer' };
  const hub = `https://raw.githubusercontent.com/${way(repo)}/${encodeURIComponent(version)}/${way(path)}`, copy = `https://cdn.jsdelivr.net/gh/${way(repo)}@${version}/${way(path)}`, order = alone || !/^[0-9a-f]{40}$/.test(version) ? [hub, hub] : silent ? [copy, hub, copy, hub] : [hub, copy, hub, copy];
  let r = null;
  for (const [n, u] of order.entries()) {
    const x = await got(u, calm, quiet).catch(e => { if (u === hub && e.name === 'AbortError') silent = true; return null; }); if (x?.ok) return x;
    if (x && u === hub) { r = x; if (x.status < 500 && x.status !== 429) return x; }                        // GitHub said no; the copy is not asked whether it knows better
    if (n < order.length - 1) await new Promise(f => setTimeout(f, 200 * 2 ** n));
  }
  return r;
}
