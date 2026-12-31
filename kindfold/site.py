"""The website of this repository: the map as first page, README.md as about.html, and KindFoldMap itself and its forms as one long page each."""
import hashlib, json, os, re, shutil
from . import text
from .draw import CSS, draw, e, only, q
from .home import CLOSED
from .live import BIGGEST, MAP, Here, Live, Trouble, every
from .read import HERE, load
from .uses import beside, written

CARD = '<a class="card" href="{0}/index.html"><b>{1}</b><span>{2}</span><small>{3}</small></a>'
MORE = ('.piece{background:#fff;border:1px solid #c4c4cc;border-radius:12px;padding:10px 18px 14px;margin:0 0 14px;max-width:900px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;max-width:900px;margin:0 0 18px}'
        '.card{display:block;background:#1f5fbf;color:#fff;border-radius:12px;padding:14px 18px;text-decoration:none}.card b{display:block;font-size:21px}.card span{display:block;margin:4px 0}')


def site(out, folder=HERE):
    os.makedirs(out, exist_ok=True); cards = []; at = os.environ.get('FOLDERS_AT', '').rstrip('/')
    for n, there in (('itself', ''), ('forms', 'forms')):
        w = draw(os.path.join(folder, there), os.path.join(out, n), at and f'{at}/{there}'.rstrip('/'), run=True, fetch=True)
        name, says = (w.root.name, w.root.data.get('promise', '')) if n != 'forms' else ('The vocabulary', 'all forms, drawn by the same program')
        k = sum(1 for _ in w.all()); st = str(w.root.data.get('status', ''))
        if n == 'itself': libraries = w.libraries.seen
        cards.append(CARD.format(q(n), e(name), e(says), f'{k} concepts' + (f' · {e(st)}' if st else '')))
    cards = ''.join(cards)

    def where(m):                                          # a link in the README, as it has to be on the website
        t, to = m[1], m[2]
        if re.match(r'https?://', to): return m[0]
        if to == 'LANGUAGE.md': return f'[{t}](language.html)'
        return f'[{t}]({at.replace("/tree/", "/blob/")}/{to})' if at else t
    B = text.md(re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', where, open(os.path.join(folder, 'README.md'), encoding='utf8').read()), folder)
    page = lambda t, body: f'<!doctype html><html lang="en"><meta charset="utf-8">{only()}<meta name="viewport" content="width=device-width,initial-scale=1"><title>{t}</title><style>{CSS}{MORE}</style>{body}</html>'
    piece = lambda t, x: f'<div class="piece"><h2>{e(t)}</h2>{x}</div>'
    has_map = os.path.isfile(os.path.join(folder, 'map', 'index.html'))
    if has_map: the_map(out, folder, libraries, 'KindFoldMap')
    with open(os.path.join(out, 'about.html' if has_map else 'index.html'), 'w', encoding='utf8') as f:
        f.write(page(B[0][0], f'<h1>{e(B[0][0])}</h1>' + ('<p><a href="index.html">← to the map</a></p>' if has_map else '') + f'<div class="piece">{B[0][1]}</div><h2>KindFoldMap itself, each as one long page</h2><div class="cards">{cards}</div>' + ''.join(piece(t, x) for t, x in B[1:])))
    with open(os.path.join(out, 'language.html'), 'w', encoding='utf8') as f:
        L = text.md(open(os.path.join(folder, 'LANGUAGE.md'), encoding='utf8').read(), folder)
        f.write(page(L[0][0], '<p><a href="about.html">← back</a></p>' + ''.join(piece(t, x) for t, x in L)))


LONG, PICTURE = 400000, ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.bmp', '.ico')       # a text longer than that is read only on a tap (map/read.js), so it lies in a file of its own; as a picture does


def the_map(out, folder, libraries=None, name=''):
    """the map in the browser, with this folder beside it, so that the first map asks nobody. What is committed goes along and nothing else; each repository checked out inside, at every depth, lies in a file of its own.
    libraries: those of the folder, if they are known already. Gives (repositories, files, bytes of the first page and of the rest, [what is closed], how much is not committed)"""
    at = Here(folder); live = Live(at); here = os.environ.get('GITHUB_REPOSITORY') if name else None; more = os.path.join(out, 'in'); size = [0, 0]
    if not at.gitdir: raise Trouble(f'{folder} is no repository of git: a page to hand over holds what is committed, and nothing else')
    def put(b, end=''):
        f = hashlib.sha256(b).hexdigest()[:24] + end; os.makedirs(more, exist_ok=True); size[1] += len(b)
        with open(os.path.join(more, f), 'wb') as o: o.write(b)
        return 'in/' + f
    def one(w, way):
        F, others, left, subs = {}, {}, set(), []
        for f in w['list']:
            p, L = f['path'], f['path'].split('/'); shut = next((i for i, x in enumerate(L) if x in CLOSED), None)
            if shut is not None: left.add('/'.join(L[:shut + 1])); continue
            if f['size'] > BIGGEST: others[p] = [f['size']]; continue
            code, b = live.text(p, 'committed', w['commit'], '', way)
            if code != 200: raise Trouble(f'{way + "/" * bool(way) + p} {b}')
            try: t = b.decode('utf8')
            except UnicodeDecodeError: t = None
            if t is not None and len(b) <= LONG: F[p] = t
            else: others[p] = [len(b), put(b)] if t is not None or p.lower().endswith(PICTURE) else [len(b)]
        for s in w['subs']:
            if any(x in CLOSED for x in s['path'].split('/')): continue
            if 'why' in s: subs.append({k: s[k] for k in ('path', 'id', 'why')}); continue
            o = one(s['world'], way + '/' * bool(way) + s['path']); b = json.dumps(o, ensure_ascii=False, default=str).encode()
            subs.append({'path': s['path'], 'id': s['id'], 'file': put(b, '.json'), 'many': len(o['files']) + len(o['others']), 'size': len(b)})
        seen = libraries if libraries is not None and not way else load(os.path.join(at.top, way), True).libraries.seen; called = lambda p: written(beside(here, p[2]) if here and p[2].startswith('../') else p)
        return {'name': name if name and not way else w['name'], 'at': f'github:{here}@{w["commit"]}' if here and not way else 'folder:' + ('kindfold' if name and not way else w['name']), 'origin': w['origin'], 'files': F, 'others': others, 'left': sorted(left), 'wrong': w['wrong'], 'cut': w['cut'], 'subs': subs,
                'libraries': {called(p): {'uses': uses, 'forms': forms} for p, (uses, forms) in seen.items() if p[0] or p[2].startswith('../')}}      # the others lie in this repository
    try:
        w = live.fresh()
        if not w['commit']: raise Trouble(f'nothing is committed in {folder} yet, so there is nothing to hand over')
        os.makedirs(out, exist_ok=True)
        for f in os.listdir(more) if os.path.isdir(more) else ():          # of the time before: what is no longer shown must not be handed over
            if re.fullmatch(r'[0-9a-f]{24}(\.json)?', f): os.remove(os.path.join(more, f))
        for f in os.listdir(MAP):
            if f.endswith(('.html', '.css', '.js', '.json')): shutil.copyfile(os.path.join(MAP, f), os.path.join(out, f)); size[0] += os.path.getsize(os.path.join(out, f))
        b = json.dumps(one(w, ''), ensure_ascii=False, default=str).encode(); size[0] += len(b)
        with open(os.path.join(out, 'own.json'), 'wb') as f: f.write(b)
        L = list(every(w)); return len(L), sum(len(x['list']) for _, x in L), size, [(p + '/' * bool(p) + s['path'], s['why']) for p, x in L for s in x['subs'] if 'why' in s], sum(len(x['changed']) for _, x in L)
    finally: live.texts.close(); at.close()
