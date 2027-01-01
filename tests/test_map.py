"""The map in the browser reads a folder as read.py does: the same concepts, order, colours and links"""
import json, os, re, shutil, subprocess, tempfile, unittest
from kindfold.read import HERE, load, words
from kindfold.uses import written

AT, PACKED = os.path.join(HERE, 'forms'), os.path.join(HERE, 'map', 'forms.json')
NODE = os.environ.get('NODE') or shutil.which('node')
PLACES = ['.', 'forms']
ASKS = re.compile(r'''(?:from|import) ?['"]\./([\w./-]+)['"]|new URL\(['"]([\w./-]+)['"], import|(?:src|href)=["']([\w./-]+\.(?:js|css))["']''')


class Map(unittest.TestCase):
    def both(self, p):
        """the folder as Python reads it and as the page does. The page gets the libraries that Python has read: they may lie beside this repository, or come from GitHub"""
        w = load(os.path.join(HERE, p), fetch=True); self.assertEqual(w.words.absent, [], w.wrong)
        L = json.dumps({written(at): {'uses': uses, 'forms': forms} for at, (uses, forms) in w.libraries.seen.items()}, default=str)
        o = subprocess.run([NODE, 'tests/read.mjs', p, 'map/forms.json', '-'], input=L, cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)
        return w, json.loads(o.stdout)

    def test_the_forms_packed_along_are_the_forms(self):
        self.assertEqual(json.loads(words(PACKED)), forms(), 'forms/ was changed: python3 -m tests.test_map packs it again')

    @unittest.skipUnless(NODE, 'no Node here')
    def test_same_concepts_and_links(self):
        for p in PLACES:
            with self.subTest(p):
                w, there = self.both(p); there = {c['path']: c for c in there['concepts']}
                here = {c.path: dict(path=c.path, kind=c.kind, library=c.library, name=c.name, colour=w.kinds.get(c.kind, {}).get('draw', {}).get('colour'), kids=[k.path for k in c.kids],
                                     links=[[n, z.path, x] for n, _, x, z, _ in w.ends(c) if z], lost=[[n, x] for n, _, x, z, _ in w.ends(c) if not z]) for c in w.all()}
                self.assertEqual(set(here), set(there))
                for k in here: self.assertEqual({**here[k], 'links': sorted(here[k]['links']), 'lost': sorted(here[k]['lost'])}, {**there[k], 'links': sorted(there[k]['links']), 'lost': sorted(there[k]['lost'])})

    @unittest.skipUnless(NODE, 'no Node here')
    def test_same_answers(self):
        """a question asked on the map gets from every concept what World.answer gives"""
        def told(v): return ' · '.join(f'{k.replace("_", " ").replace("-", " ")}: {told(x)}' for k, x in v.items()) if isinstance(v, dict) else ' · '.join(map(told, v)) if isinstance(v, list) else 'yes' if v is True else 'no' if v is False else str(v)
        for p in PLACES:
            w, there = self.both(p); there = there['asked']; here = {}
            for n, v in w.views.items():
                if not (v.get('look') or v.get('words') or v.get('back')): continue
                L = here[n] = {}
                for c in w.all():
                    if not (c.kind in v.get('of', []) if c.found else w.is_a(c.kind, v.get('of'))): continue
                    a = w.answer(v, c)
                    if a and v.get('missing') or not a and v.get('silent') == '': continue
                    L[c.path] = [True, told(a[1]) + ('' if a[2] is c else f' (from “{a[2].name}”)')] if a else [False, v.get('silent', 'says nothing yet')]
            for n in here:
                with self.subTest(p, asks=n): self.assertEqual(here[n], there.get(n, {}))

    def test_the_door_stands_on_our_own_first_page_alone(self):
        """hidden until our own map is there, above the map and not on it, and no address in it that the page could not open"""
        page, app = (words(os.path.join(HERE, 'map', f)) for f in ('index.html', 'app.js')); door = re.search(r'<section id="welcome"[^>]* hidden>.*?</section>', page, re.S)
        self.assertTrue(door); self.assertLess(door.end(), page.index('<main>')); self.assertEqual(len(re.findall(r'<button type="button" class="soft" value="[\w-]+/[\w.-]+">', door[0])), 3)
        itself = re.compile(re.search(r'const ITSELF = /(.+?)/i;', app)[1].replace('\\/', '/'), re.I)
        for at, on in (('github:KindFoldMap/kindfoldmap@' + 'a' * 40, True), ('folder:kindfold', True), ('github:KindFoldMap/kindfoldmap-two@1', False), ('folder:kindfold-of-mine', False), ('github:pallets/click@1', False)): self.assertEqual(bool(itself.search(at)), on, at)

    def test_every_part_of_the_page_is_there(self):
        """each file that index.html or another file of the map asks for lies in map/"""
        at = os.path.join(HERE, 'map'); todo, seen = ['index.html'], set()
        while todo:
            f = todo.pop()
            if f in seen: continue
            seen.add(f); self.assertTrue(os.path.isfile(os.path.join(at, f)), f'{f} is missing')
            if f.endswith(('.js', '.html')): todo += [next(filter(None, m)) for m in ASKS.findall(words(os.path.join(at, f)))]
        self.assertGreater(len(seen), 15)

    def test_the_page_about_it_shows_every_picture(self):
        from kindfold import site
        with tempfile.TemporaryDirectory() as t:
            site.site(t); b = open(os.path.join(t, 'about.html'), encoding='utf8').read(); self.assertNotIn('can’t be drawn', b); self.assertIn('src="data:image/png;base64,', b)
            for f in ('forms.json', 'lock.html'): self.assertTrue(os.path.isfile(os.path.join(t, f)), f)      # a page that was open before the update asks for them there

    def test_the_page_says_which_build_it_is(self):
        """a picture of the page is enough to know which one it was; nobody writes the number by hand"""
        from unittest import mock
        from kindfold import live, site
        line = lambda t: re.search(r'<a id="build"[^>]*>([^<]*)</a>', t)[1]; self.assertEqual(line(words(os.path.join(HERE, 'map', 'index.html'))), 'KindFoldMap')
        with tempfile.TemporaryDirectory() as t: site.the_parts(t); self.assertEqual(line(words(os.path.join(t, 'index.html'))), f'KindFoldMap {live.build()}'); self.assertRegex(live.build(), r'^\d+\.\d+\.\d+( · [0-9a-f]{7}\+?)?$')
        with tempfile.TemporaryDirectory() as t, mock.patch.object(live, 'HERE', t):
            run = lambda *a: subprocess.run(['git', '-c', 'user.name=x', '-c', 'user.email=x@example.org', '-C', t, *a], check=True, capture_output=True, text=True).stdout.strip(); shutil.copy(os.path.join(HERE, 'pyproject.toml'), t); os.mkdir(t + '/map'); open(t + '/map/a.js', 'w').close(); new = live.build.__wrapped__; version = new()
            self.assertRegex(version, r'^\d+\.\d+\.\d+$'); run('init', '-q'); self.assertEqual(new(), version); run('add', '.'); run('commit', '-qm', 'one'); c = run('rev-parse', 'HEAD')[:7]; self.assertEqual(new(), f'{version} · {c}'); open(t + '/map/b.js', 'w').close(); self.assertEqual(new(), f'{version} · {c}+')

    def test_a_new_page_never_takes_the_parts_of_an_older_one(self):
        """a browser keeps each file for a while: what index.html asks for changes its address when it changes itself, and what somebody else put there stays"""
        from unittest import mock
        from kindfold import site
        with tempfile.TemporaryDirectory() as t:
            m, out = t + '/map', t + '/out'; shutil.copytree(os.path.join(HERE, 'map'), m); os.makedirs(out + '/page-notes'); at = lambda: sorted(d for d in os.listdir(out) if d.startswith('page-'))
            with mock.patch.object(site, 'MAP', m):
                site.the_parts(out); one = at(); site.the_parts(out); self.assertEqual(at(), one); self.assertEqual(len(one), 2)
                with open(m + '/draw.js', 'a', encoding='utf8') as f: f.write('// new')
                site.the_parts(out); two = at(); self.assertEqual(len(two), 2); self.assertIn('page-notes', two); self.assertNotEqual(one, two)
            todo, seen = ['index.html'], set()
            while todo:
                f = todo.pop()
                if f in seen: continue
                seen.add(f); self.assertTrue(os.path.isfile(os.path.join(out, f)), f'{f} is missing')
                if f.endswith(('.js', '.html')): todo += [os.path.normpath(os.path.join(os.path.dirname(f), next(filter(None, g)))) for g in ASKS.findall(words(os.path.join(out, f)))]
            self.assertEqual({os.path.dirname(f) for f in seen}, {'', next(d for d in two if d != 'page-notes')}); self.assertGreater(len(seen), 15)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_all_modules_are_asked_for_at_once(self):
        """index.html names each module that the page takes in, so that a phone doesn't find them one behind the other"""
        at = os.path.join(HERE, 'map'); self.assertEqual(sorted(re.findall(r'<link rel="modulepreload" href="([^"]+)">', words(os.path.join(at, 'index.html')))), sorted(f for f in os.listdir(at) if f.endswith('.js') and f != 'app.js'))

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_token_goes_to_github_alone(self):
        o = subprocess.run([NODE, 'tests/github.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_what_is_proposed_stands_on_the_map_and_moves_no_box(self):
        o = subprocess.run([NODE, 'tests/shows.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_the_list_of_folders_and_the_page_on_github(self):
        o = subprocess.run([NODE, 'tests/tree.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_what_one_looks_for_is_read_and_found(self):
        o = subprocess.run([NODE, 'tests/seek.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_line_between_folders_counts_files_and_their_tests_apart(self):
        o = subprocess.run([NODE, 'tests/between.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_only_the_large_parts_and_what_hangs_on_what(self):
        o = subprocess.run([NODE, 'tests/large.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_an_import_in_python_means_what_python_means(self):
        o = subprocess.run([NODE, 'tests/python.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_package_is_found_by_its_name_and_lines_come_while_reading(self):
        o = subprocess.run([NODE, 'tests/packages.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_kind_decides_its_sidebar(self):
        o = subprocess.run([NODE, 'tests/side.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_text_that_nobody_touched_stays_letter_by_letter(self):
        o = subprocess.run([NODE, 'tests/prose.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_only_what_is_ticked_goes_along(self):
        o = subprocess.run([NODE, 'tests/pick.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_lines_take_the_gaps(self):
        o = subprocess.run([NODE, 'tests/ways.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_lines_lie_side_by_side(self):
        o = subprocess.run([NODE, 'tests/cables.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_how_much_room_each_box_gets(self):
        o = subprocess.run([NODE, 'tests/room.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_what_taps_and_keys_do(self):
        o = subprocess.run([NODE, 'tests/hands.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_who_hears_of_it(self):
        o = subprocess.run([NODE, 'tests/heard.mjs'], cwd=HERE, capture_output=True, text=True, timeout=120); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_silent_download_ends(self):
        o = subprocess.run([NODE, 'tests/net.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_versions_and_repositories_inside(self):
        o = subprocess.run([NODE, 'tests/versions.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_repositories_that_lie_here(self):
        o = subprocess.run([NODE, 'tests/inside.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_what_a_link_may_change(self):
        o = subprocess.run([NODE, 'tests/linked.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_whole_organisation(self):
        o = subprocess.run([NODE, 'tests/org.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_what_one_can_do(self):
        o = subprocess.run([NODE, 'tests/does.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_library_says_what_it_brings(self):
        o = subprocess.run([NODE, 'tests/brings.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_many_forms_like_each_other(self):
        o = subprocess.run([NODE, 'tests/forms.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_library_comes_alone(self):
        o = subprocess.run([NODE, 'tests/library.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_picture_is_measured_first(self):
        o = subprocess.run([NODE, 'tests/picture.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_proposal_is_written_whole_or_not_at_all(self):
        o = subprocess.run([NODE, 'tests/write.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_no_line_can_stop_the_page(self):
        o = subprocess.run([NODE, 'tests/slow.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)


def forms(): return {f[:-5]: words(os.path.join(AT, f)) for f in sorted(os.listdir(AT)) if f.endswith('.toml')}


if __name__ == '__main__':
    with open(PACKED, 'w', encoding='utf8') as o: o.write(json.dumps(forms(), ensure_ascii=False, indent=0) + '\n')
