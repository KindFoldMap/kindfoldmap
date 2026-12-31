// Where the words about a folder lie: open, as about.toml, NAME.toml and forms/, or all of them in one hidden folder. The same rules as in kindfold/home.py.
// In any folder, HOME/about.toml speaks about the folder, HOME/add.py.toml about the file add.py beside it, and HOME/forms/ holds the project's own kinds. What is hidden wins over the open one that says the same.
export const HOME = '.kindfoldmap';                          // the one place in the page where the name stands

const base = p => p.slice(p.lastIndexOf('/') + 1), dirOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '', at = (d, f) => d ? `${d}/${f}` : f;

/** the file that speaks about a folder, or null; has(path): is there such a file? */
export const about = (d, has) => [`${HOME}/about.toml`, 'about.toml'].map(f => at(d, f)).find(has) ?? null;
/** the folders with a project's own forms, the one that wins first */
export const forms = d => [at(d, `${HOME}/forms`), at(d, 'forms')];
/** where the hidden description of a file lies; null for one called just "about": there the words about the folder lie */
export const beside = p => base(p) === 'about' ? null : at(dirOf(p), `${HOME}/${base(p)}.toml`);

/** the file where the words about a box lie, or where they would go: hidden for a file, for a folder as the nearest folder above it has them, and hidden when none has any. null: nothing can be written about it (a function, a sentence found in a text, a closed box, a file called just "about").
    Whether it is there already: proposal.now().has(path) */
export function describing(n) {
  if (!n || n.closed || n.ghost || n.found) return null;
  if (n.dir !== undefined) {
    if (n.file) return n.file;
    let u = n.up; while (u && !u.file) u = u.up;
    return at(n.dir, u && base(dirOf(u.file)) !== HOME ? 'about.toml' : `${HOME}/about.toml`);
  }
  if (n.concept) return n.file; if (n.kind !== 'file') return null;
  return n.up?.concept && n.up.dir === undefined ? n.up.file : beside(n.path);                    // the body of a concept: that one speaks for it
}
