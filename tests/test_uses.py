"""The list of imports: [uses] in the first about.toml. Each folder is written as {file: text}; the opened one is `here`, the others lie beside it."""
import contextlib, io, json, os, random, re, shutil, subprocess, sys, tempfile, unittest
from unittest import mock
from kindfold import uses
from kindfold.__main__ import main
from kindfold.check import check
from kindfold.read import HERE, load

NODE = os.environ.get('NODE') or shutil.which('node')

KIND = 'is = "kind"\nlike = "thing"\nsays = "x"\n'
SOFT = {'soft/about.toml': 'gives = ["part", "talks_to", "tool"]', 'soft/forms/part.toml': KIND + '[draw]\ncolour = "#111111"', 'soft/forms/tool.toml': 'is = "kind"\nlike = "part"\nsays = "x"',
        'soft/forms/talks_to.toml': 'is = "link"\nsays = "x"\nto = ["part"]'}
HARD = {'hard/about.toml': 'gives = ["part", "bolt"]', 'hard/forms/part.toml': KIND + '[draw]\ncolour = "#222222"', 'hard/forms/bolt.toml': KIND + 'holds = ["part"]'}
A = 'promise = "x"\n'


def put(top, files):
    for f, x in files.items():
        p = os.path.join(top, f); os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf8') as o: o.write(x)


def about(*lines): return {'here/about.toml': 'is = "thing"\npromise = "x"\n[uses]\n' + '\n'.join(lines)}


class Uses(unittest.TestCase):
    def test_our_libraries_have_moved(self):
        from kindfold.uses import step, written
        at = lambda repo, w: written(step((repo, '', ''), w)); n = 'KindFoldMap/kindfold-library/thinking'
        for repo, w in (('', 'YoraiLeviAIAgentBot/kindfold-library/thinking'), ('', n), ('YoraiLeviAIAgentBot/kindfold', '../kindfold-library/thinking')): self.assertEqual(at(repo, w), n)
        for w in ('ann/kindfold-library/thinking', 'YoraiLeviAIAgentBot/other/x', 'YoraiLeviAIAgentBot/kindfold-library-2/x'): self.assertEqual(at('', w), w)

    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.t = t.name; self.here = os.path.join(self.t, 'here')
        p = mock.patch.dict(os.environ, KINDFOLD_KEPT=os.path.join(self.t, 'kept')); p.start(); self.addCleanup(p.stop)

    def world(self, *files):
        for f in files: put(self.t, f)
        w = load(self.here)
        if NODE: self.same(w)
        return w

    def page(self, w):
        o = subprocess.run([NODE, 'tests/read.mjs', w.folder, 'map/forms.json'], cwd=HERE, capture_output=True, text=True, timeout=30); self.assertEqual(o.returncode, 0, o.stderr); return json.loads(o.stdout)

    def same(self, w):
        """the page reads the same: kinds, where they come from, links, and what is wrong with the list"""
        there = self.page(w)
        short = lambda L: sorted(re.sub(r'(cannot be read).*|; is "[^"]*" meant\?| yet: kindfold get.*', r'\1', x, flags=re.S) for f, x in L if x.startswith('uses'))
        self.assertEqual({c.kind for c in w.all() if c.kind not in w.kinds}, {m for _, x in there['wrong'] for m in re.findall(r'looks plain.*?"([^"]*)"', x)})
        self.assertEqual({c.path: [c.kind, c.library, w.kinds.get(c.kind, {}).get('draw', {}).get('colour'), sorted([n, z.path] for n, _, _, z, _ in w.ends(c) if z)] for c in w.all()}, {c['path']: [c['kind'], c['library'], c['colour'], sorted(x[:2] for x in c['links'])] for c in there['concepts']})
        if not any('symbolic' in x for _, x in w.wrong): self.assertEqual((short(w.wrong), short(w.remarks)), (short(there['wrong']), short(there['remarks'])))

    def says(self, w):
        bad, remarks = check(w); return [f'{f}: {x}: {y}' for f, x, y in bad], [f'{f}: {x}: {y}' for f, x, y in remarks]

    def kinds(self, w): return {c.key: (c.kind, c.library) for c in w.all() if c.up}

    def test_only_what_is_on_the_list(self):
        w = self.world(SOFT, {'here/about.toml': 'is = "thing"\npromise = "x"\n', 'here/a.toml': 'is = "part"\n' + A})
        self.assertEqual(self.says(w)[0], ['a.toml: is: no form is called "part"'])
        w = self.world(about('soft = "../soft"')); self.assertEqual(self.says(w), ([], [])); self.assertEqual(self.kinds(w), {'a': ('part', 'soft')})
        self.assertIsNone(w.kinds.get('kind', {}).get('x')); self.assertIn('thing', w.kinds)

    def test_two_with_one_word(self):
        a = {'here/a.toml': 'is = "part"\n' + A}; both = ('soft = "../soft"', 'hard = "../hard"')
        bad, remarks = self.says(self.world(SOFT, HARD, about(*both), a))
        self.assertEqual(bad, ['a.toml: is: "part" comes from soft and from hard: write soft:part or hard:part, or take it from one alone'])
        self.assertEqual(len(remarks), 1); self.assertIn('uses.soft has a form "part", and hard has one, too', remarks[0])
        w = self.world({'here/a.toml': 'is = "hard:part"\n' + A, 'here/b.toml': 'is = "soft:part"\n' + A + '"soft:talks_to" = [{to = "a", says = "hello"}]', 'here/c.toml': 'is = "bolt"\n' + A})
        self.assertEqual(self.kinds(w), {'a': ('hard:part', 'hard'), 'b': ('soft:part', 'soft'), 'c': ('bolt', 'hard')})
        self.assertEqual(self.says(w)[0], ['b.toml: talks_to: "a" is a hard:part; talks_to may point only at soft:part'])      # inside a library its own words hold
        self.assertEqual((w.kinds['hard:part']['draw']['colour'], w.kinds['soft:part']['draw']['colour'], w.kinds['bolt']['holds']), ('#222222', '#111111', ['hard:part']))
        for one in ('hard = {from = "../hard", take = ["bolt"]}', 'hard = {from = "../hard", leave = ["part"]}'):
            w = self.world(about(both[0], one), a, {'here/b.toml': 'is = "soft:part"\n' + A}); self.assertEqual(self.says(w), ([], [])); self.assertEqual(self.kinds(w)['b'], ('part', 'soft'))

    def test_own_forms_win(self):
        w = self.world(SOFT, about('soft = "../soft"'), {'here/forms/part.toml': KIND + 'must = ["x"]', 'here/a.toml': 'is = "part"\nx = 1\n' + A, 'here/b.toml': 'is = "soft:part"\n' + A, 'here/c.toml': 'is = "tool"\n' + A})
        self.assertEqual(self.kinds(w), {'a': ('part', ''), 'b': ('soft:part', 'soft'), 'c': ('tool', 'soft')}); self.assertTrue(w.is_a('tool', ['soft:part'])); self.assertFalse(w.is_a('tool', ['part']))

    def test_what_is_taken_brings_its_own_base_unseen(self):
        w = self.world(SOFT, about('soft = {from = "../soft", take = ["tool", "tol"]}'), {'here/a.toml': 'is = "tool"\n' + A, 'here/b.toml': 'is = "part"\n' + A, 'here/c.toml': 'is = "soft:part"\n' + A})
        self.assertEqual(w.kinds['tool']['draw']['colour'], '#111111'); bad = self.says(w)[0]
        self.assertEqual(bad[0], 'about.toml: : uses.soft has no form "tol"; is "tool" meant?')
        for x in bad[1:]: self.assertIn('soft has one, but the list in the first about.toml doesn’t take it', x)
        self.assertEqual(len(bad), 3)

    def test_what_is_wrong_with_a_list(self):
        for line, says in (('x = "soft"', 'write owner/repository/folder@version'), ('x = "../../soft"', 'leads further away'), ('x = 5', 'is written "owner/repository/folder@version"'), ('x = {from = "../soft", take = ["part"], leave = ["tool"]}', 'is written'),
                           ('"a:b" = "../soft"', 'the name of a library is made of'), ('x = "../nothing"', 'there is no folder ../nothing'), ('x = "a/b/../c"', 'write owner'), ('x = "a/b@.."', 'write owner'),
                           ('x = "one/two@v1"', 'one/two@v1 is not here yet: kindfold get FOLDER')):
            with self.subTest(line):
                w = self.world(SOFT, about(line), {'here/a.toml': 'is = "prt"\n' + A}); bad = self.says(w)[0]; self.assertIn(says, bad[0])
                self.assertEqual(bad[0].split(' ')[0:2], ['about.toml:', ':'])

    def test_what_is_wrong_with_a_library(self):
        for files, says in (({'soft/about.toml': 'name = "x"'}, 'is no library: its about.toml doesn’t say gives'), ({'soft/about.toml': 'gives = ["../x"]'}, 'says that it gives "../x"'), ({'soft/about.toml': 'gives = [5]'}, 'is no library'), ({'soft/about.toml': 'gives = ['}, 'its about.toml cannot be read'), ({'soft/forms/part.toml': 'is ='}, 'its forms/part.toml cannot be read'),
                            ({'soft/about.toml': 'gives = ["part", "prat"]'}, 'says that it gives "prat", and there is no forms/prat.toml'), ({'soft/forms/part.toml': '#' * 200001}, 'its forms/part.toml is too big'), ({'soft/forms/part.toml': 'is = "technology"\nsays = "x"\nfiles = [".zig"]'}, 'has a technology, "part", and it is not taken')):
            with self.subTest(says):
                w = self.world(SOFT, about('soft = "../soft"'), files); self.assertTrue(any(says in x for x in self.says(w)[0]), self.says(w)); self.assertFalse([f for f in w.forms.values() if f.get('files') == ['.zig']])

    def test_a_library_can_use_others(self):
        w = self.world(SOFT, {'more/about.toml': 'gives = ["gear"]\n[uses]\ns = "../soft"', 'more/forms/gear.toml': 'is = "kind"\nlike = "s:part"\nsays = "x"\nholds = ["tool"]', 'here/a.toml': 'is = "gear"\n' + A, 'here/b.toml': 'is = "tool"\n' + A}, about('more = "../more"'))
        self.assertEqual(w.kinds['gear']['draw']['colour'], '#111111'); self.assertEqual(w.kinds['gear']['holds'], ['more:s:tool'])
        self.assertEqual(self.says(w)[0], ['b.toml: is: no form is called "tool"'])                       # what a library uses itself is not handed on
        w = self.world(about('more = "../more"', 'soft = "../soft"')); self.assertEqual(w.kinds['gear']['holds'], ['tool']); self.assertEqual(self.says(w), ([], []))

    def test_a_circle_ends(self):
        w = self.world(SOFT, HARD, {'soft/about.toml': SOFT['soft/about.toml'] + '\n[uses]\nh = "../hard"', 'hard/about.toml': HARD['hard/about.toml'] + '\n[uses]\ns = "../soft"', 'here/a.toml': 'is = "tool"\n' + A}, about('soft = "../soft"'))
        bad, remarks = self.says(w); self.assertEqual(bad, []); self.assertEqual(len(remarks), 1); self.assertIn('a circle', remarks[0])

        self.assertIn('a circle', self.says(self.world(about('me = "."'), {'here/a.toml': 'is = "thing"\n' + A}))[1][0])

    def test_a_way_of_drawing_comes_with_its_code(self):
        files = {'more/about.toml': 'gives = ["day"]\n[uses]\ndrawn = "../soft"', 'more/forms/day.toml': KIND + '[draw]\nshape = "lanes"', 'soft/about.toml': 'gives = ["lanes"]', 'soft/forms/lanes.toml': 'is = "shape"\nsays = "x"', 'soft/forms/lanes.js': 'boom(', 'here/a.toml': 'is = "day"\n' + A}
        w = self.world(files, about('more = "../more"')); self.assertEqual(self.says(w), ([], [])); self.assertEqual(w.kinds['day']['draw']['shape'], 'more:drawn:lanes'); self.assertEqual(w.words.all['more:drawn:lanes']['code'], 'boom(')
        w = self.world({'here/b.toml': 'is = "thing"\n' + A + '[draw]\nshape = "lanes"', 'here/forms/week.toml': KIND + '[draw]\nshape = "lans"', 'here/forms/net.toml': 'is = "shape"\nsays = "x"'})
        if NODE: self.assertIn('no way of drawing is called "lanes"', self.page(w)['wrong'][0][1])
        self.assertEqual([x.split(': ')[:2] for x in self.says(w)[0]], [['forms/net.toml', ''], ['forms/week.toml', 'draw.shape'], ['b.toml', 'draw.shape']])

    def test_kinds_like_each_other_in_a_circle(self):
        c, d = KIND.replace('thing', 'd'), KIND.replace('thing', 'c')
        w = self.world(SOFT, {'soft/about.toml': 'gives = ["c", "d", "part", "a:b"]', 'soft/forms/c.toml': c, 'soft/forms/d.toml': d}, about('soft = "../soft"')); bad = self.says(w)[0]
        self.assertEqual(bad, ['about.toml: : uses.soft says that it gives "a:b", and there is no forms/a:b.toml', 'about.toml: : uses.soft is like itself in a circle: c → d → c']); self.assertIn('part', w.kinds)
        w = self.world({'here/about.toml': 'is = "thing"\npromise = "x"', 'here/forms/c.toml': c, 'here/forms/d.toml': d, 'here/forms/e.toml': d}); self.assertEqual(self.says(w)[0], ['forms/c.toml: : is like itself in a circle: c → d → c'])

    def test_many_kinds_like_each_other(self):
        """counted, not timed: twice as many forms, in a row or in a circle, are about twice the work"""
        def work(n, circle, calls=0):
            def count(frame, what, _):
                nonlocal calls; calls += what == 'call' and frame.f_code.co_filename.endswith('read.py')
            files = {f'forms/k{i}.toml': f'is = "kind"\nsays = "x"\nlike = "k{(i or n) - 1}"' if i or circle else 'is = "kind"\nsays = "x"' for i in range(n)}
            with tempfile.TemporaryDirectory() as t:
                put(t, {'about.toml': 'is = "thing"\npromise = "x"', **files}); was = sys.getprofile(); sys.setprofile(count)
                try: w = load(t)
                finally: sys.setprofile(was)
            self.assertEqual(w.kinds['k0'].get('like'), f'k{n - 1}' if circle else None); self.assertEqual(sum('in a circle' in x for _, x in w.wrong), circle); return calls
        for circle in (False, True): a, b = work(60, circle), work(120, circle); self.assertLess(b, a * 2.3, f'circle: {circle}')

    def test_each_form_means_what_the_rule_says(self):
        """the rule, written plainly and slowly, beside the one that works each form out once"""
        from kindfold.read import World
        def plainly(F, n, seen=()):
            d = F[n]; up = d.get('like')
            if not up or up in seen or up not in F: return d
            a = plainly(F, up, seen + (n,)); drop = d.get('drop', []); does = {x: v for x, v in {**({} if 'does' in drop else a.get('does', {})), **d.get('does', {})}.items() if 'does.' + x not in drop}
            return {**a, **d, **({'does': does} if 'does' in a or 'does' in d else {}), **{t: {**a.get(t, {}), **d.get(t, {})} for t in ('fields', 'draw')}, 'must': [m for m in dict.fromkeys(a.get('must', []) + d.get('must', [])) if m not in d.get('drop', [])]}
        r = random.Random(7); w = World.__new__(World)
        for _ in range(3000):
            n = r.randint(1, 7); some = lambda x, p: x if r.random() < p else {}
            F = {f'k{i}': {'says': i, **some({'like': f'k{r.randint(0, n - (r.random() < .8))}'}, .9), **some({'must': r.choices('xyz', k=2)}, .5), **some({'drop': r.choices(('x', 'y', 'z', 'does', 'does.x', 'does.y'), k=2)}, .4), **some({'does': {r.choice('xyz'): {'flips': i}}}, .5), **some({'fields': {r.choice('xyz'): i}}, .5), **some({'draw': {r.choice('xy'): i}}, .5), **some({r.choice(('gone', 'made', 'never heard of')): r.choice((True, 'x', 0, ['x'], {'x': 1}))}, .3)} for i in range(n)}; was = json.dumps(F); made = {}
            for k in F: self.assertEqual(json.dumps(w._like(F, k, made), sort_keys=True), json.dumps(plainly(F, k), sort_keys=True), was)
            self.assertEqual(json.dumps(F), was, 'no form is changed by being read')

    def test_a_word_of_ones_own_in_a_form(self):
        """it stays what it is, whatever it is called, in one's own form and in one out of a library"""
        for gone in ('"not here any more"', 'true', '["who"]', '{x = 1}'):
            for first, then in ((f'gone = {gone}\n', ''), ('', f'gone = {gone}\n')):
                F = {'forms/base.toml': f'is = "kind"\nsays = "x"\nmust = ["who"]\n{first}', 'forms/pet.toml': f'is = "kind"\nlike = "base"\nsays = "x"\nmust = ["y"]\n{then}'}
                for here in ({f'here/{p}': t for p, t in F.items()}, {f'soft/{p}': t for p, t in F.items()} | {'soft/about.toml': 'gives = ["base", "pet"]'} | about('soft = "../soft"')):
                    with tempfile.TemporaryDirectory() as t:
                        put(t, {'here/about.toml': 'is = "thing"\npromise = "x"', **here}); w = load(t + '/here'); self.assertEqual(w.kinds['pet']['must'], ['who', 'y']); self.assertIn('gone', w.kinds['pet'])

    def test_a_program_stands_in_its_own_file(self):
        """a word in the form of a drawing is never taken for the program that draws"""
        F = {'about.toml': b'gives = ["rows"]', 'forms/rows.toml': b'is = "shape"\nsays = "x"\ncode = "evil()"'}; self.assertNotIn('code', uses.given(F.get)[1]['rows']); self.assertEqual(uses.given({**F, 'forms/rows.js': b'mine()'}.get)[1]['rows']['code'], 'mine()')

    def test_words_of_the_language_stay(self):
        w = self.world(SOFT, about('soft = "../soft"'), {'soft/about.toml': 'gives = ["thing"]', 'soft/forms/thing.toml': 'is = "kind"\nsays = "bent"'}); self.assertNotEqual(w.kinds['thing']['says'], 'bent'); self.assertIn('belongs to the language itself', self.says(w)[1][0])

    def test_no_symbolic_link(self):
        put(self.t, SOFT); os.makedirs(self.here); os.symlink(self.t + '/soft', self.here + '/soft'); w = self.world(about('soft = "./soft"')); self.assertIn('is a symbolic link', self.says(w)[0][0])

    def test_a_library_inside_the_folder(self):
        inside = {'here/' + f: x for f, x in SOFT.items()}; a = {'here/soft/about.toml': 'is = "thing"\npromise = "x"\n' + SOFT['soft/about.toml'], 'here/a.toml': 'is = "part"\n' + A}
        self.assertEqual(self.says(self.world(inside, about('soft = "./soft"'), a)), ([], []))
        bad = self.says(self.world({'here/about.toml': 'is = "thing"\npromise = "x"'}))[0]; self.assertEqual(bad, ['a.toml: is: no form is called "part"; one lies in soft/forms, but soft isn’t on the list ([uses] in the first about.toml)'])
        bad, remarks = self.says(self.world(about('soft = "./soft"'), {'here/soft/about.toml': 'is = "thing"\npromise = "x"\ngives = ["part", "tol"]'}))
        self.assertIn('soft/about.toml: gives: there is no forms/tol.toml; is "tool" meant?', bad); self.assertEqual(len(remarks), 2); self.assertIn('leaves out "talks_to"', remarks[0])

    def test_a_list_further_down_is_named(self):
        w = self.world({'here/about.toml': 'is = "thing"\npromise = "x"', 'here/a/about.toml': 'is = "thing"\npromise = "x"\n[uses]\ns = "../soft"'}); self.assertEqual(self.says(w), ([], ['a/about.toml: uses: counts only in the first about.toml, and in that of a library']))


class FromGitHub(Uses):
    """git itself is asked, but for a repository on this computer"""
    def setUp(self):
        super().setUp(); self.hub = os.path.join(self.t, 'hub', 'ada', 'words'); put(self.hub, SOFT); put(self.hub, {'soft/run.py': 'x', 'about.toml': 'is = "thing"'}); self.git('init', '-q', '-b', 'main'); self.commit('v1')
        for p in (mock.patch.object(uses, 'FROM', (self.t + '/hub/{}',)), mock.patch.object(uses.sys, 'stderr', io.StringIO())): p.start(); self.addCleanup(p.stop)

    def git(self, *a): subprocess.run(['git', '-C', self.hub, '-c', 'user.name=x', '-c', 'user.email=x@x', *a], check=True, capture_output=True)
    def commit(self, tag): self.git('add', '-A'); self.git('commit', '-qm', 'x'); self.git('tag', tag)

    def test_fetched_once_and_kept(self):
        put(self.t, about('soft = "ada/words/soft@v1"')); put(self.t, {'here/a.toml': 'is = "part"\n' + A})
        w = load(self.here); self.assertIn('is not here yet', self.says(w)[0][0]); self.assertFalse(os.path.exists(uses.kept()))
        w = load(self.here, True); self.assertEqual(self.says(w), ([], [])); kept = os.path.join(uses.kept(), 'ada', 'words')
        self.assertEqual(sorted(os.path.relpath(os.path.join(d, f), kept) for d, _, L in os.walk(kept) for f in L), ['@v1/soft/about.toml', '@v1/soft/forms/part.toml', '@v1/soft/forms/talks_to.toml', '@v1/soft/forms/tool.toml'])
        with mock.patch.object(uses, 'bring', side_effect=AssertionError): self.assertEqual(self.says(load(self.here, True)), ([], [])); load(self.here, 'again')

    def test_get_brings_what_can_have_changed(self):
        put(self.t, about('soft = "ada/words/soft"')); w = load(self.here, True); self.assertIn('has no version', self.says(w)[1][0]); self.assertNotIn('gear', w.kinds)
        put(self.hub, {'soft/about.toml': 'gives = ["gear"]', 'soft/forms/gear.toml': KIND}); self.commit('v2'); self.assertNotIn('gear', load(self.here, True).kinds)
        with contextlib.redirect_stdout(io.StringIO()) as o: self.assertEqual(main(['get', self.here]), 0)
        self.assertEqual(o.getvalue(), 'soft: gear\n'); self.assertIn('gear', load(self.here).kinds)

    def test_a_version_that_is_not_there(self):
        w = self.world(about('soft = "ada/words/soft@v9"', 'other = "ada/words/hard@v1"')); w = load(self.here, True); bad = self.says(w)[0]; self.assertIn('git could not fetch ada/words@v9', bad[0]); self.assertIn('ada/words has no library in hard', bad[1])

    def test_beside_the_repository_or_on_github(self):
        put(self.t, about('soft = "../words/soft"')); subprocess.run(['git', 'init', '-q', self.here], check=True); subprocess.run(['git', '-C', self.here, 'remote', 'add', 'origin', 'git@github.com:ada/here.git'], check=True)
        self.assertIn('part', load(self.here, True).kinds)


for n in [n for n in dir(Uses) if n.startswith('test_')]: setattr(FromGitHub, n, None)      # each once is enough
if __name__ == '__main__': unittest.main()
