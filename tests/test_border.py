"""A link across the border of a repository: a design in several repositories, one inside the other, read by both readers"""
import json, os, shutil, subprocess, sys, tempfile, threading, unittest
from kindfold import live
from kindfold.border import modules, outside, repo_at, same
from kindfold.check import check
from kindfold.draw import draw
from kindfold.read import HERE, load, words
from kindfold.site import the_map

NODE = os.environ.get('NODE') or shutil.which('node')
FORM = {'forms/talks_to.toml': 'is = "link"\nsays = "says something to it"\n', 'forms/part.toml': 'is = "kind"\nlike = "thing"\nsays = "a part"\n'}
CODE = {**FORM, 'about.toml': 'is = "part"\nname = "The code"\npromise = "works"\ntalks_to = "../room//door"\n', 'open.toml': 'is = "part"\npromise = "opens"\n'}
ROOM = {**FORM, 'about.toml': 'is = "part"\nname = "The room"\npromise = "holds us"\ntalks_to = "../adapter//"\n', 'door.toml': 'is = "part"\npromise = "lets in"\ntalks_to = ["../room-code//open", "hall"]\n', 'hall.toml': 'is = "part"\npromise = "leads on"\n', 'a/about.toml': 'is = "part"\npromise = "one side"\n', 'a/twin.toml': 'is = "part"\npromise = "one"\n', 'b/about.toml': 'is = "part"\npromise = "other side"\n', 'b/twin.toml': 'is = "part"\npromise = "two"\n'}
ADAPTER = {**FORM, 'about.toml': 'is = "part"\npromise = "between them"\ntalks_to = [{to = "../room//door", says = "knock"}, "our-shared-world/room//a/twin", "../elsewhere//far"]\n', 'plug.toml': 'is = "part"\npromise = "fits"\ntalks_to = ["../room//dor", "../room//twin", "../room@v1//door", "door"]\n'}
MEGA = {**FORM, 'about.toml': 'is = "part"\npromise = "all of it"\ntalks_to = ["../room//hall", "our-shared-world/adapter//"]\n'}


def git(at, *a): subprocess.run(['git', '-C', at, '-c', 'user.name=x', '-c', 'user.email=x@x', '-c', 'protocol.file.allow=always', *a], check=True, capture_output=True, text=True, env={**os.environ, 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_SYSTEM': '/dev/null'})


class Border(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = tempfile.mkdtemp(); at = cls.at = f'{cls.t}/our-shared-world'
        for n, F, subs in (('room-code', CODE, {}), ('room', ROOM, {'code': 'room-code'}), ('adapter', ADAPTER, {}), ('mega', MEGA, {'parts/room': 'room', 'adapter': 'adapter'})):
            d = f'{at}/{n}'; os.makedirs(d); git(d, 'init', '-q')
            for f, x in F.items():
                os.makedirs(os.path.dirname(f'{d}/{f}'), exist_ok=True)
                with open(f'{d}/{f}', 'w', encoding='utf8') as o: o.write(x)
            for p, m in subs.items(): git(d, 'submodule', '--quiet', 'add', f'{at}/{m}', p)
            git(d, 'add', '.'); git(d, 'commit', '-qm', 'in')
        for n, where in (('mega', 'whole'), ('adapter', 'alone/adapter')): git(cls.t, 'clone', '-q', '--recurse-submodules', f'{at}/{n}', where)
        cls.whole, cls.alone = f'{cls.t}/whole', f'{cls.t}/alone/adapter'

    @classmethod
    def tearDownClass(cls): shutil.rmtree(cls.t)

    def page(self, at, way):
        o = subprocess.run([NODE, 'tests/border.mjs', at, str(way)], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr); return json.loads(o.stdout)

    def test_the_words(self):
        self.assertEqual(outside('../room//a/b', 'our/adapter'), ('our/room', 'a/b')); self.assertEqual(outside('our/room//', ''), ('our/room', '')); self.assertEqual(outside('../room//x', ''), ('./room', 'x'))
        for s in ('room', 'a/room', 'https://x.org/y', 'our/room@v1//x', '//x', '../..//x', 'a/b/c//x'): self.assertIsNone(outside(s, 'our/adapter'), s)
        self.assertEqual([repo_at('../room.git', 'our/mega'), repo_at('git@github.com:our/room.git'), repo_at('/tmp/x/our/room'), repo_at('../room'), repo_at('https://gitlab.com/our/room')], ['our/room', 'our/room', 'our/room', './room', ''])
        self.assertTrue(same('Our/room', 'our/Room') and same('./room', 'our/room') and not same('one/room', 'two/room') and not same('', 'our/room'))

    def test_a_repository_inside_is_one_box(self):
        w = load(self.whole); self.assertEqual(modules(self.whole, ''), {'parts/room': 'our-shared-world/room', 'adapter': 'our-shared-world/adapter'})
        self.assertEqual([(c.path, c.name) for c in w.all()], [('', 'whole'), ('adapter', 'adapter'), ('parts/room', 'The room')])
        self.assertEqual([(n, z.path) for n, _, _, z, _ in w.ends(w.root)], [('talks_to', 'parts/room'), ('talks_to', 'adapter')])

    def test_check_looks_into_each_of_them(self):
        bad, remarks = check(load(self.whole)); say = lambda L: sorted((f, x) for f, _, x in L if '//' in x)
        self.assertEqual(say(bad), [('adapter/plug.toml', '"../room//twin" stands more than once in our-shared-world/room; write parent/twin behind the //')])
        self.assertIn(('adapter/plug.toml', 'talks_to', 'nothing in our-shared-world/room is called "dor"; is "door" meant?'), bad); self.assertEqual(len(bad), 2, bad)
        self.assertEqual([f for f, x in say(remarks)], ['adapter/about.toml']); self.assertIn('leads into our-shared-world/elsewhere', say(remarks)[0][1])

    def test_check_of_one_alone(self):
        """nothing beside it: only remarks for what lies outside; with the other one beside it, that one is looked into"""
        bad, remarks = check(load(self.alone)); self.assertEqual([x for _, _, x in bad], ['"../room@v1//door" is no name: write owner/repository//name, or ../repository//name, without a version', 'nothing is called "door"']); self.assertEqual(len([x for _, _, x in remarks if 'leads into' in x]), 2)
        git(self.t, 'clone', '-q', f'{self.at}/room', 'alone/room')
        try: bad, remarks = check(load(self.alone)); self.assertEqual(len([x for _, _, x in bad if 'our-shared-world/room' in x]), 2, bad); self.assertEqual(len([x for _, _, x in remarks if 'leads into' in x]), 1)
        finally: shutil.rmtree(f'{self.t}/alone/room')

    def test_a_border_is_drawn(self):
        w = draw(self.alone, f'{self.t}/out'); self.assertEqual([c.path for c in w.all() if c.repo is not None], ['//our-shared-world/room', '//our-shared-world/elsewhere'])
        with open(f'{self.t}/out/index.html', encoding='utf8') as f: self.assertIn('another repository: our-shared-world/room', f.read())

    @unittest.skipUnless(NODE, 'no Node here')
    def test_the_page_draws_the_lines(self):
        p = self.page(self.whole, 2); L = [tuple(x[:3]) for x in p['links']]; room, plug = 'parts/room', 'adapter/plug.toml'
        for x in [('', room + '/hall.toml'), ('', 'adapter'), ('adapter', room + '/door.toml'), ('adapter', room + '/a/twin.toml'), (room, 'adapter'), (room + '/door.toml', room + '/code/open.toml'), (room + '/code', room + '/door.toml'), (plug, room)]: self.assertIn((x[0], 'talks_to', x[1]), L)
        self.assertEqual([e[:3] for e in p['edge']], [['adapter//our-shared-world/elsewhere', 'elsewhere', 'talks to far']]); self.assertEqual(sorted(x[1] for x in p['lost']), ['../room@v1//door', 'door'])
        self.assertEqual(sorted(x[1] for x in p['wrong'] if '//' in x[1]), ['talks to "../room//dor": nothing there is called so', 'talks to "../room//twin": that name stands there more than once; write parent/twin behind the //'])

    @unittest.skipUnless(NODE, 'no Node here')
    def test_the_same_from_kindfold_open_and_on_a_page(self):
        """at every depth, without a tap: the lines run between the same boxes as when the page reads git itself"""
        was = self.page(self.whole, 2); at = live.Here(self.whole); v = live.Live(at); s = live.Server(v); threading.Thread(target=s.serve_forever, args=(.05,), daemon=True).start()
        try: self.assertEqual(self.page(f'{s.host}/{s.word}', 'live'), was)
        finally: s.shutdown(); s.server_close(); v.texts.close()
        out = f'{self.t}/page'; n, k, (first, rest), shut, loose = the_map(out, self.whole); self.assertEqual((n, k, shut, loose), (4, 22, [], 0)); self.assertEqual(self.page(out, 'own'), was)
        self.assertEqual(sorted(json.loads(words(out + '/own.json'))['files']), ['.gitmodules', 'about.toml', 'forms/part.toml', 'forms/talks_to.toml']); self.assertEqual(len(os.listdir(out + '/in')), 3)

    def test_a_page_to_hand_over_holds_what_is_committed(self):
        def run(*a): return subprocess.run([sys.executable, '-m', 'kindfold', 'site', *a], cwd=HERE, capture_output=True, text=True, timeout=60)
        f, out = f'{self.t}/loose', f'{self.t}/handed'; shutil.copytree(self.whole, f, symlinks=True); room = f + '/parts/room'
        for p, x in ((f + '/.env', 'HUSHHUSH'), (room + '/door.toml', 'is = "part"\npromise = "HUSHHUSH"\n')):
            with open(p, 'w', encoding='utf8') as o: o.write(x)
        os.makedirs(out + '/in'); open(out + '/in/mine.txt', 'w').close(); open(f'{out}/in/{"0" * 24}.json', 'w').close(); o = run(out, f); self.assertEqual(o.returncode, 0, o.stderr); self.assertIn('4 repositories', o.stdout); self.assertIn('2 files are not committed', o.stderr)
        L = os.listdir(out + '/in'); self.assertIn('mine.txt', L); self.assertEqual(len(L), 4)                     # what lay there before stays, but for an older page's
        for d, _, F in os.walk(out):
            for n in F:
                with open(os.path.join(d, n), encoding='utf8') as x: self.assertNotIn('HUSHHUSH', x.read())
        shutil.rmtree(f + '/adapter'); os.mkdir(f + '/adapter'); o = run(out, f); self.assertIn('closed: adapter is another repository, and it is not fetched', o.stderr); self.assertEqual(len(os.listdir(out + '/in')), 3)
        os.mkdir(self.t + '/plain'); o = run(out, self.t + '/plain'); self.assertEqual(o.returncode, 1); self.assertIn('no repository of git', o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_the_page_closed_and_alone(self):
        """a closed repository: the line ends at its box; alone: the other ones stand at the edge, as Python has them"""
        p = self.page(self.whole, 0); self.assertEqual([x[2:] for x in p['links']], [['adapter', ''], ['parts/room', 'hall']]); self.assertEqual(p['edge'], [])
        p = self.page(self.alone, 0); w = load(self.alone); self.assertEqual([e[1:] for e in p['edge']], [['room', 'talks to door, twin, dor', ''], ['elsewhere', 'talks to far', '']])
        self.assertEqual(sorted({(x[0], x[2].split('/')[-1]) for x in p['links']}), sorted({(c.path, z.path.split('/')[-1]) for c in w.all() for _, _, _, z, _ in w.ends(c) if z}))
        self.assertIn(['', 'talks_to', '//./room', 'door: says: knock'], p['links'])
