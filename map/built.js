// Two things a link can say about its other end: which version of it this side was built for (built_for = "1.2"), and that it is a page on the web (to = "https://…"). The same rules as in kindfold/built.py.
// Nothing here works out which of two versions is the newer one, and nothing is guessed: what can't be found out is "not known", with the reason.
const COMMIT = /^(?:[0-9a-f]{40}|[0-9a-f]{64}|(?=[0-9]*[a-f])[0-9a-f]{7,39})$/, SCHEME = /^[a-z][a-z0-9+.-]*:/i, PLACE = /^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::[0-9]{1,5})?(?:[/?#][!-~]*)?$/i;
/** a name that looks like a version: only such a tag is called one */
const VERSION = /^v?[0-9][\w.+-]*$/, short = id => id.slice(0, 7), bare = v => v.replace(/^v(?=[0-9])/, '');
export const alike = (a, b) => bare(a) === bare(b);

/** a link that names an address: {url, host}, or {no: why it is refused}; null when it is none */
export function page(to) {
  if (!SCHEME.test(to)) return null; const m = to.length <= 2000 && to.startsWith('https://') && !/["<>\\^`{|}]/.test(to) && PLACE.exec(to);
  return m ? { url: to, host: m[1].toLowerCase() } : { no: /^https:\/\//.test(to) ? 'is no plain https address: other signs than those of an address are written as %20 and so on, and no name or password stands before the host' : 'is refused: a link to the web begins with https://' };
}

/** want: what this side was built for. there: {said: the version the other end gives itself, stands: the commit it stands at, tags: {name: commit} or null, lack: why something is missing}
    → {now, fits: true, false, or null when it is not known, why} */
export function fits(want, { said, stands, tags, lack }) {
  if (said && alike(want, said)) return { now: said, fits: true };
  if (COMMIT.test(want)) return !stands ? { fits: null, why: lack || 'nobody knows the commit it stands at' } : stands.startsWith(want) ? { now: short(stands), fits: true } : { now: short(stands), fits: false };
  if (said) return { now: said, fits: false }; if (!tags || !stands) return { fits: null, why: lack || 'it says no version, and its tags could not be read' };
  const T = Object.keys(tags), same = T.filter(t => alike(want, t)); if (!same.length) return { fits: null, why: `it says no version, and has no tag ${want}` };
  if (same.some(t => tags[t] === stands)) return { now: same.find(t => tags[t] === stands), fits: true };
  return { now: T.filter(t => tags[t] === stands && VERSION.test(t)).sort((a, b) => b.length - a.length || (a < b ? -1 : 1))[0] || short(stands), fits: false };
}
/** must the tags be asked for? They can cost a question */
export const asks = (want, { said, stands }) => !!stands && !said && !COMMIT.test(want);
/** the sentence that the line and its box say */
export const told = (want, r, where = '') => `built for ${want}` + (r.fits ? '' : r.fits === false ? `, now ${r.now}${where && ` (in ${where})`}` : `; what it is now is not known: ${r.why}`);
