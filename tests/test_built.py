"""What a link says about its other end: which version of it this side was built for, and that it is a page on the web. Both readers say the same"""
import json, os, shutil, subprocess, sys, tempfile, threading, unittest
from kindfold import built, live
from kindfold.check import check
from kindfold.draw import draw
from kindfold.read import HERE, load, words
from kindfold.site import the_map
from .test_border import FORM, git

NODE = os.environ.get('NODE') or shutil.which('node')
WHY = 'what it is now is not known: '
PAGES = ['https://example.org', 'https://example.org/a?b=c#d', 'https://EXAMPLE.org:8443/x%20y', 'https://xn--bcher-kva.example/', 'https://localhost', 'https://example.org//twice']
REFUSED = ['http://example.org', 'javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'vbscript:x', 'mailto:a@example.org', 'HTTPS://example.org', 'https:example.org', 'https://', 'https:///x', 'https://user@example.org/', 'https://user:word@example.org/',
           'https://example.org\\@else.org/', 'https://exämple.org/', 'https://example.org/a b', 'https://example.org/\n', 'https://example.org/"x', 'https://example.org/<x>', 'https://example.org/\u202e', 'https://.example.org/', 'https://example..org', 'https://example.org:99999999/', 'https://example.org/' + 'x' * 2000]
NAMES = ['room', '../room//door', 'our/room//', ' javascript:alert(1)', '//example.org', 'a/b', '', 'java\nscript:x']


class Built(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = tempfile.mkdtemp(); at = f'{cls.t}/our'
        def put(d, F):
            for f, x in F.items():
                os.makedirs(os.path.dirname(f'{d}/{f}'), exist_ok=True)
                with open(f'{d}/{f}', 'w', encoding='utf8') as o: o.write(x)
            git(d, 'add', '.'); git(d, 'commit', '-qm', 'in')
        def id_(d): return subprocess.run(['git', '-C', d, 'rev-parse', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()
        for n in ('contract', 'tagged', 'plain', 'shut', 'impl'): os.makedirs(f'{at}/{n}'); git(f'{at}/{n}', 'init', '-q')
        part = 'is = "part"\npromise = "p"\n'
        put(f'{at}/contract', {**FORM, 'about.toml': part + 'version = "1.4"\n', 'terms.toml': part, 'own.toml': part + 'version = "v2.0"\n'}); git(f'{at}/contract', 'tag', '9.9')
        put(f'{at}/tagged', {**FORM, 'about.toml': part}); git(f'{at}/tagged', 'tag', 'v1.0'); put(f'{at}/tagged', {'more.toml': part}); git(f'{at}/tagged', 'tag', '-a', '-m', 'x', 'v1.1'); git(f'{at}/tagged', 'tag', 'latest')
        put(f'{at}/plain', {**FORM, 'about.toml': part}); put(f'{at}/shut', {**FORM, 'about.toml': part}); cls.plain, cls.tagged = id_(f'{at}/plain'), id_(f'{at}/tagged')
        cls.L = {   # name of the part: (to, built_for, what is said)
            'moved': ('../contract//terms', '1.2', 'now 1.4 (in contract)'), 'same': ('../contract//terms', '1.4', ''), 'with-v': ('../contract//', 'v1.4', ''), 'nearest': ('../contract//own', '1.4', 'now v2.0'), 'said-first': ('../contract//', '9.9', 'now 1.4'), 'not-in-the-box': ('../tagged//more', '1.0', 'now v1.1 (in tagged)'),
            'tag-old': ('../tagged//', '1.0', 'now v1.1'), 'tag-same': ('../tagged//', 'v1.1', ''), 'tag-word': ('../tagged//', 'latest', ''), 'tag-none': ('../tagged//', '0.9', WHY + 'it says no version, and has no tag 0.9'),
            'plain-none': ('../plain//', '1.0', WHY + 'it says no version, and has no tag 1.0'), 'commit-same': ('../plain//', cls.plain[:9], ''), 'commit-whole': ('../plain//', cls.plain, ''), 'commit-other': ('../plain//', 'abcdef1', f'now {cls.plain[:7]}'),
            'away': ('../elsewhere//x', '1.0', None), 'closed': ('../shut//', '1.0', None), 'inside': ('rule', '1', 'now 2')}
        put(f'{at}/impl', {**FORM, 'about.toml': part, 'rule.toml': part + 'version = "2"\n', **{f'{n}.toml': f'{part}talks_to = [{{ to = "{to}", built_for = "{w}", says = "hello" }}]\n' for n, (to, w, _) in cls.L.items()},
            'web.toml': part + 'talks_to = ["https://example.org/spec?x=1", { to = "https://docs.example.org/", says = "the words" }]\n', 'bad.toml': part + 'talks_to = ["javascript:alert(1)", "http://example.org", { to = "rule", built_for = 2 }]\n'})
        for n in ('contract', 'tagged', 'plain', 'shut'): git(f'{at}/impl', 'submodule', '--quiet', 'add', f'{at}/{n}', f'with/{n}')
        git(f'{at}/impl', 'commit', '-qm', 'subs'); git(cls.t, 'clone', '-q', '--recurse-submodules', f'{at}/impl', 'whole'); cls.whole = f'{cls.t}/whole'
        shutil.rmtree(f'{cls.whole}/with/shut'); os.mkdir(f'{cls.whole}/with/shut'); git(f'{cls.whole}/with/tagged', 'tag', 'MARKER-mine'); git(f'{cls.whole}/with/tagged', 'tag', 'MARKER-old', 'HEAD~1')
        cls.is_ = {n: f'built for {w}' + ('' if s == '' else f'; {s}' if s and s.startswith(WHY) else f', {s}' if s else f'; {WHY}') for n, (_, w, s) in cls.L.items()}

    @classmethod
    def tearDownClass(cls): shutil.rmtree(cls.t)

    def same(self, got):
        for n, want in self.is_.items(): (self.assertTrue(got[n].startswith(want) and len(got[n]) > len(want), (n, got[n])) if want.endswith(WHY) else self.assertEqual(got[n], want, n))

    def js(self, at, way):
        o = subprocess.run([NODE, 'tests/built.mjs', at, str(way)], cwd=HERE, input=json.dumps(PAGES + REFUSED + NAMES), capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr); return json.loads(o.stdout)

    def test_python_says_it(self):
        w = load(self.whole); O = built.Others(w); self.same({c.key: built.told(s['built_for'], O.built(w, c, x, z, s['built_for'])) for c in w.all() for _, _, x, z, s in w.ends(c) if z and isinstance(s.get('built_for'), str)})

    def test_check(self):
        """moved on, or not known: a remark. A wrong form: a broken promise"""
        bad, remarks = check(load(self.whole)); said = {f[:-5]: x.split(': ', 1)[1] for f, _, x in remarks if 'built for' in x}
        self.assertIn('../contract//terms', ' '.join(x for _, _, x in remarks)); want = {n: s for n, s in self.is_.items() if ', now' in s or WHY in s}; self.assertEqual(sorted(said), sorted(want)); self.same({**self.is_, **said})
        self.assertEqual({f for f, _, _ in bad}, {'bad.toml'}, bad); t = ' '.join(x for _, _, x in bad); self.assertEqual(len(bad), 3, bad); self.assertEqual(t.count('begins with https://'), 2); self.assertIn('has to be text, in quotes', t)

    def test_drawn_by_python(self):
        draw(self.whole, f'{self.t}/out')
        with open(f'{self.t}/out/index.html', encoding='utf8') as f: h = f.read()
        self.assertIn('built for 1.2, now 1.4 (in contract)', h); self.assertIn('<a class="web" href="https://example.org/spec?x=1" target="_blank" rel="noopener noreferrer">', h); self.assertNotIn('href="javascript', h); self.assertNotIn('href="http:', h)

    def test_which_addresses(self):
        for x in PAGES: self.assertEqual(built.page(x)[0], x)
        for x in REFUSED: self.assertTrue(built.page(x) and not built.page(x)[0] and built.page(x)[2], x)
        for x in NAMES: self.assertIsNone(built.page(x), x)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_the_map_says_the_same(self):
        """read from git, from "kindfold open", and from a page that is handed over"""
        def look(p):
            self.same(p['built']); self.assertEqual(p['pages'], [['web', 'https://example.org/spec?x=1', 'example.org', ''], ['web', 'https://docs.example.org/', 'docs.example.org', 'says: the words']])
            t = ' '.join(x for _, x in p['wrong']); self.assertEqual(t.count('begins with https://'), 2, t); self.assertIn('built_for has to be text', t); self.assertEqual(p['says']['moved'], 'built for 1.2, now 1.4 (in contract); says: hello'); self.assertEqual(p['lost'], [])
            self.assertEqual(p['addresses'], [[x, built.page(x)[1], built.page(x)[2]] if built.page(x) else None for x in PAGES + REFUSED + NAMES])
        look(self.js(self.whole, 1)); s = live.Server(v := live.Live(live.Here(self.whole))); threading.Thread(target=s.serve_forever, args=(.05,), daemon=True).start()
        try: look(self.js(f'{s.host}/{s.word}', 'live'))
        finally: s.shutdown(); s.server_close(); v.texts.close()
        out = f'{self.t}/page'; the_map(out, self.whole); look(self.js(out, 'own')); own = json.loads(words(out + '/own.json'))
        self.assertEqual(own['tags']['with/tagged'], {'v1.0': own['tags']['with/tagged']['v1.0'], 'v1.1': self.tagged, 'latest': self.tagged})
        for d, _, F in os.walk(out):
            for n in F:
                with open(os.path.join(d, n), 'rb') as x: self.assertNotIn(b'MARKER', x.read(), 'a tag of this computer that no file names')

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_closed_repository_is_not_known(self):
        p = self.js(self.whole, 0)['built']; self.assertIn(WHY, p['tag-old']); self.assertEqual(p['commit-same'], self.is_['commit-same']); self.assertEqual(p['commit-other'], self.is_['commit-other']); self.assertEqual(p['inside'], 'built for 1, now 2')

    @unittest.skipUnless(NODE, 'no Node here')
    def test_signs(self):
        o = subprocess.run([NODE, 'tests/signs.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)
