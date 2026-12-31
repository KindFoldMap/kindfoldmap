// Which branches, tags and commits there are to choose from. Asked only when somebody wants to choose: GitHub answers about 60 questions an hour without a login.
import { asker } from './files.js';

/** {now: {id, name?}, first?: the branch GitHub shows, branches: [{name, id}], tags: [{name, id}], more: are there more than these?, commits(id or name) → Promise<[{id, says, when: Date, who}]>, the newest first}.
    Null for something that has no history here. token: as in fromGitHub */
export async function versions(files, { token = '' } = {}) {
  if (files.versions) return files.versions();
  const m = /^github:([\w-]+)\/([\w.-]+?)(?:@([0-9a-f]{40})|\/tree\/(.+))?$/.exec(files.at || ''); if (!m || files.live) return null;
  const O = `${m[1]}/${m[2]}`, ask = asker(O, token), api = `https://api.github.com/repos/${O}`, json = async u => (await ask(api + u, 'application/vnd.github+json')).json(), named = L => L.map(x => ({ name: x.name, id: x.commit.sha }));
  const [about, B, T] = await Promise.all([json(''), json('/branches?per_page=100'), json('/tags?per_page=100')]), first = about.default_branch, branches = named(B);
  branches.sort((a, b) => (b.name === first) - (a.name === first)); const tags = named(T), id = m[3] || '', name = m[4] ? decodeURIComponent(m[4]) : (branches.find(b => b.id === id) || tags.find(t => t.id === id))?.name;
  return {
    now: { id, ...(name && { name }) }, first, branches, tags, more: B.length === 100 || T.length === 100,
    async commits(from = id || 'HEAD') { return (await json(`/commits?per_page=30&sha=${encodeURIComponent(from)}`)).map(c => ({ id: c.sha, says: c.commit.message.split('\n')[0], when: new Date(c.commit.committer.date), who: c.commit.author.name })); }
  };
}
