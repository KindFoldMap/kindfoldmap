"""The words about a folder in one hidden folder: each rule once, and the page reads the same as the program"""
import contextlib, io, json, os, re, shutil, subprocess, tempfile, unittest
from unittest import mock
from kindfold import uses
from kindfold.__main__ import main
from kindfold.check import check
from kindfold.home import HOME as H
from kindfold.read import HERE, load, words
from kindfold.tries import tries

NODE = os.environ.get('NODE') or shutil.which('node')
T, KIND = 'is = "thing"\npromise = "x"\n', 'is = "kind"\nlike = "thing"\nsays = "x"\n'
ROOT = {f'{H}/about.toml': T}


class Home(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.t = os.path.join(t.name, 'here'); os.makedirs(self.t)
        p = mock.patch.dict(os.environ, KINDFOLD_KEPT=os.path.join(t.name, 'kept')); p.start(); self.addCleanup(p.stop)

    def put(self, *more):
        for f, x in {k: v for m in more for k, v in m.items()}.items():
            p = os.path.join(self.t, f); os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'w', encoding='utf8') as o: o.write(x)

    def world(self, *more, wrong=(), remarks=()):
        """reads the folder with both, and holds one against the other; wrong: the start of each broken promise"""
        self.put(*more); w = load(self.t); bad, soft = check(w); said = [f'{f}: {x}' for f, _, x in bad]
        for L, M in ((said, wrong), ([f'{f}: {x}' for f, _, x in soft], remarks)):
            self.assertEqual(len(L), len(M), L)
            for y in M: self.assertTrue(any(y in x for x in L), (y, L))
        if NODE:
            o = subprocess.run([NODE, 'tests/read.mjs', self.t, 'map/forms.json'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr); there = json.loads(o.stdout)
            here = {c.path: [c.kind, c.library, c.name, [k.path for k in c.kids], sorted([n, z.path] for n, _, _, z, _ in w.ends(c) if z)] for c in w.all()}
            self.assertEqual(here, {c['path']: [c['kind'], c['library'], c['name'], c['kids'], sorted(l[:2] for l in c['links'])] for c in there['concepts']})
        return w

    def at(self, w, path): return next(c for c in w.all() if c.path == path)

    def test_the_name_stands_in_one_place(self):
        for d, end in (('kindfold', '.py'), ('map', '.js')):
            L = [f for f in sorted(os.listdir(os.path.join(HERE, d))) if f.endswith(end) and re.search(r'''['"`/]\.kindfoldmap\b''', words(os.path.join(HERE, d, f)))]; self.assertEqual(L, ['home' + end])

    def test_all_of_it_hidden(self):
        """a folder, a file, a kind, a link and a way of drawing, and not one more file to be seen"""
        w = self.world(ROOT, {f'{H}/forms/service.toml': KIND + '[draw]\nshape = "net"', f'{H}/forms/net.toml': 'is = "shape"\nsays = "x"', f'{H}/forms/net.js': 'draw()', f'{H}/forms/asks.toml': 'is = "link"\nsays = "x"\nto = ["service"]',
                              'add.py': 'x = 1', 'sub/more.py': 'y = 1', f'{H}/add.py.toml': 'is = "service"\npromise = "adds"\nasks = ["more"]', f'sub/{H}/about.toml': T, f'sub/{H}/more.py.toml': 'is = "service"\npromise = "x"\nasks = ["add.py"]'})
        a = self.at(w, f'{H}/add.py.toml'); self.assertEqual((a.name, a.of, a.files), ('add.py', 'add.py', [('add.py', 'x = 1')])); self.assertEqual(w.root.files, [])

    def test_folders_on_the_way_need_no_words(self):
        w = self.world(ROOT, {'a/b/c.py': 'z = 1', f'a/b/{H}/c.py.toml': T, 'other/x.py': ''})
        self.assertEqual([c.path for c in w.all()], ['', 'a', 'a/b', f'a/b/{H}/c.py.toml'])

    def test_a_project_inside_keeps_its_words(self):
        """below a silent folder, what brings its own kinds or its own list begins anew, hidden as well as open; what only describes stays"""
        mine, part = 'is = "recipe"\npromise = "x"', 'vendor/lib'
        def page():
            if not NODE: return None
            o = subprocess.run([NODE, 'tests/read.mjs', self.t, 'map/forms.json'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr); o = json.loads(o.stdout); return o['wrong'], {c['path']: (c['kind'], c['library']) for c in o['concepts']}
        kinds, uses_ = {'forms/recipe.toml': KIND}, {'about.toml': mine + '\n[uses]\nfood = "../food"'}; food = {'vendor/food/about.toml': 'gives = ["recipe"]', 'vendor/food/forms/recipe.toml': KIND}
        for name, more, library in (('kinds', {'about.toml': mine, **kinds}, ''), ('list', uses_, 'food')):
            for at in ('', H + '/'):
                for deep in ({}, {f'vendor/other/{H}/c.py.toml': T, 'vendor/other/c.py': ''}, {f'vendor/{H}/other.txt.toml': T, 'vendor/other.txt': ''}):          # vendor may be on the way to something else, or have words about a file
                    with self.subTest(name, at=at, deep=list(deep)):
                        shutil.rmtree(self.t); os.makedirs(self.t)
                        self.put(ROOT, food, {f'{part}/{at}{f}': x for f, x in more.items()}, {f'{part}/{H}/a.py.toml': mine, f'{part}/a.py': '', f'{part}/in/b.py': '', f'{part}/in/{H}/b.py.toml': mine}, deep)
                        w = load(self.t); self.assertFalse([c for c in w.all() if c.path.startswith(part)]); self.assertEqual([(f, 'project of its own' in x) for f, _, x in check(w)[1] if f == part], [(part, True)])
                        self.assertEqual([c.path for c in w.all() if 'other' in c.path], (['vendor/other'] if 'vendor/other/c.py' in deep else []) + [*deep][:1])
                        if NODE: bad, C = page(); self.assertEqual(bad, []); self.assertEqual([C[p] for p in (part, f'{part}/{H}/a.py.toml', f'{part}/in/{H}/b.py.toml')], [('recipe', library)] * 3)
        shutil.rmtree(self.t); os.makedirs(self.t); w = self.world(ROOT, {f'{H}/forms/recipe.toml': KIND, f'{part}/{H}/about.toml': mine, f'{part}/x.py': ''}); self.assertEqual(self.at(w, part).kind, 'recipe')
        w = self.world({f'vendor/{H}/x.txt.toml': T, 'vendor/x.txt': ''}); self.assertEqual((self.at(w, part).kind, self.at(w, f'vendor/{H}/x.txt.toml').of), ('recipe', 'vendor/x.txt'))          # one that only describes stays

    def test_a_file_called_about(self):
        w = self.world(ROOT, {'about': 'x', f'{H}/about.toml': T}); self.assertEqual([c.path for c in w.all()], ['']); code, said = self.new('thing', os.path.join(self.t, 'about')); self.assertEqual(code, 1); self.assertIn('called just "about"', said)

    def test_a_kind_that_holds_little(self):
        """a folder that says nothing is no broken promise, though it lies in one that holds only boxes"""
        self.world({f'{H}/forms/box.toml': KIND + 'holds = ["box"]', f'{H}/about.toml': 'is = "box"\npromise = "x"', 'a/c.py': '', f'a/{H}/c.py.toml': 'is = "box"\npromise = "x"'})

    def test_two_files_of_one_name(self):
        w = self.world(ROOT, {'add.py': '', 'add.js': '', f'{H}/add.py.toml': T, f'{H}/add.js.toml': T, 'pyproject.toml': 'a = 1', f'{H}/pyproject.toml.toml': T, 'README.md': 'x', f'{H}/README.md.toml': T + 'like = ["add.js"]'})
        self.assertEqual(w.find('add.js', w.root).of, 'add.js'); self.assertIsNone(w.find('add', w.root)); self.assertEqual(w.find('pyproject', w.root).of, 'pyproject.toml')

    def test_open_way_stays(self):
        w = self.world({'about.toml': T, 'idea.toml': T, 'add.toml': T, 'add.py': 'x', 'b.py': 'y', f'{H}/b.py.toml': T}); self.assertEqual([c.path for c in w.root.kids], ['add.toml', f'{H}/b.py.toml', 'idea.toml']); self.assertEqual(self.at(w, 'add.toml').files, [('add.py', 'x')])

    def test_said_twice(self):
        both = 'says the same thing; keep one of them'
        w = self.world({'about.toml': 'is = "thing"\npromise = "open"', f'{H}/about.toml': 'is = "thing"\npromise = "hidden"'}, wrong=['about.toml: is not read, because ' + f'{H}/about.toml {both}']); self.assertEqual(w.root.data['promise'], 'hidden')
        w = self.world({'add.toml': T, 'add.py': '', f'{H}/add.py.toml': T, 'forms/k.toml': KIND, f'{H}/forms/k.toml': KIND.replace('"x"', '"y"')}, wrong=[both, f'add.toml: is not read, because {H}/add.py.toml', f'forms/k.toml: is not read, because {H}/forms/k.toml'])
        self.assertEqual([c.path for c in w.root.kids], [f'{H}/add.py.toml']); self.assertEqual(w.kinds['k']['says'], 'y')

    def test_one_of_two_bodies_is_described(self):
        """add.toml still speaks for add.js"""
        w = self.world(ROOT, {'add.toml': T, 'add.py': '', 'add.js': 'j', f'{H}/add.py.toml': T}); self.assertEqual(self.at(w, 'add.toml').files, [('add.js', 'j')])

    def test_words_about_nothing(self):
        self.world(ROOT, {'sub/a.py': '', f'{H}/gone.py.toml': T, f'{H}/sub.toml': T}, wrong=['speaks about a file "gone.py", and none lies beside', f'a folder speaks for itself, in sub/{H}/about.toml'])

    def test_the_first_folder_is_silent(self):
        self.put({f'a/b/{H}/about.toml': T}); bad, _ = check(load(self.t)); self.assertEqual([(f, x) for f, _, x in bad], [(f'a/b/{H}', 'is not in the picture: the first folder has no about.toml, open or hidden')])

    def test_broken_or_a_link(self):
        self.world(ROOT, {'a.py': '', f'{H}/a.py.toml': 'is ='}, wrong=['cannot be read'])
        os.symlink(H, os.path.join(self.t, 'x')); os.makedirs(os.path.join(self.t, 'sub')); os.symlink(os.path.join('..', H), os.path.join(self.t, 'sub', H)); w = load(self.t); self.assertNotIn('sub', [c.path for c in w.all()])

    def test_a_library_may_hide(self):
        w = self.world({f'{H}/about.toml': T + '[uses]\nsoft = "./soft"\nhalf = "./half"', f'soft/{H}/about.toml': T + 'gives = ["part"]', f'soft/{H}/forms/part.toml': KIND, 'half/about.toml': T + 'gives = ["bolt"]', f'half/{H}/forms/bolt.toml': KIND, 'p.toml': 'is = "part"\npromise = "x"', 'b.py': '', f'{H}/b.py.toml': 'is = "bolt"\npromise = "x"'})
        self.assertEqual(self.at(w, 'p.toml').library, 'soft'); self.assertEqual(self.at(w, f'{H}/b.py.toml').library, 'half')

    def test_a_hidden_library_is_fetched(self):
        hub = os.path.join(os.path.dirname(self.t), 'hub', 'ada', 'words'); t, self.t = self.t, hub; self.put({f'soft/{H}/about.toml': 'gives = ["part"]', f'soft/{H}/forms/part.toml': KIND, 'half/about.toml': 'gives = ["bolt"]', f'half/{H}/forms/bolt.toml': KIND, f'other/{H}/about.toml': T, 'soft/x.py': ''}); self.t = t
        for a in (['init', '-q'], ['add', '-A'], ['-c', 'user.name=x', '-c', 'user.email=x@x', 'commit', '-qm', 'x'], ['tag', 'v1']): subprocess.run(['git', '-C', hub, *a], check=True, capture_output=True)
        self.put({f'{H}/about.toml': T + '[uses]\nsoft = "ada/words/soft@v1"\nhalf = "ada/words/half@v1"'})
        with mock.patch.object(uses, 'FROM', (os.path.dirname(os.path.dirname(hub)) + '/{}',)), mock.patch.object(uses.sys, 'stderr', io.StringIO()): w = load(self.t, True)
        self.assertEqual(w.wrong, []); self.assertLessEqual({'part', 'bolt'}, set(w.kinds)); at = os.path.join(uses.kept(), 'ada', 'words', '@v1'); self.assertEqual(sorted(os.listdir(at)), ['half', 'soft'])

    def test_a_program_is_tried(self):
        self.put(ROOT, {f'{H}/forms/real.toml': 'is = "link"\nsays = "x"\ntries = "examples"', 'add.py': 'def add(a, b): return a + b', f'{H}/add.py.toml': T + 'takes = "a, b"\nreal = "sum"', 'sum.toml': T + 'examples = [{a = 1, b = 2, c = 3}]'})
        self.assertEqual([(c.of, r) for c, _, r, _ in tries(load(self.t))], [('add.py', 'right')])

    def new(self, *a):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()) as e: return main(['new', *a]), e.getvalue()

    def test_new(self):
        """ordinary code gets hidden words; a project that speaks openly goes on so"""
        p = lambda *x: os.path.join(self.t, *x); self.put({'.git/HEAD': '', 'src/a.py': '', 'src/a.js': '', 'pyproject.toml': 'a = 1', 'cut.toml': 'x ='})
        for path, there in ((p(), f'{H}/about.toml'), (p('src', 'a.py'), f'src/{H}/a.py.toml'), (p('src'), f'src/{H}/about.toml'), (p('pyproject.toml'), f'{H}/pyproject.toml.toml'), (p('new'), f'new/{H}/about.toml'), (p('b.toml'), 'b.toml'), (p(H, 'forms', 'k.toml'), f'{H}/forms/k.toml')):
            with self.subTest(there): self.assertEqual(self.new('kind' if 'forms' in there else 'thing', path), (0, '')); self.assertTrue(os.path.isfile(p(there)))
        self.assertRegex(words(p(f'src/{H}/a.py.toml')), 'name += "a.py"'); self.assertEqual(self.new('k', p('src', 'a.js')), (0, ''))          # its own hidden kind
        for x in ('src', 'src/a.py', 'b.toml', 'cut.toml'): self.assertIn('is there already', self.new('thing', p(x))[1])
        self.put({'open/about.toml': T, 'open/x/y.py': ''}); self.new('thing', p('open', 'x')); self.new('thing', p('open', 'x', 'y.py')); self.assertTrue(os.path.isfile(p('open/x/about.toml')) and os.path.isfile(p(f'open/x/{H}/y.py.toml')))

    @unittest.skipUnless(NODE, 'no Node here')
    def test_the_page_puts_words_in_the_same_place(self):
        o = subprocess.run([NODE, 'tests/home.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)


if __name__ == '__main__': unittest.main()
