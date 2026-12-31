"""Ways of drawing from a library are a stranger's code: the attacks on their lock stand in door.mjs; without Node they are skipped."""
import os, shutil, subprocess, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
NODE = os.environ.get('NODE') or shutil.which('node')


@unittest.skipUnless(NODE, 'needs node')
class Door(unittest.TestCase):
    def test_attacks(self):
        r = subprocess.run([NODE, os.path.join(HERE, 'door.mjs')], capture_output=True, text=True, timeout=60); self.assertEqual(r.returncode, 0, r.stderr)


if __name__ == '__main__': unittest.main()
