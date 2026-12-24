"""Browser checks for the wide-screen deck: python3 tests/dek_smoke.py.

On wide windows the record stack, the player, and the spare-minutes panel are one device: #putar and
#pilih-... show the same screen, picking a record moves it onto the player, and the phone layout stays as it was.

Uses the cloud environment's Python Playwright and system Chromium.
No authentication, remote writes, or external assets are needed.
"""
import functools
import http.server
from pathlib import Path
import re
import threading
import unittest

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass


class DekSmoke(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True); cls.thread.start()
        cls.root = f'http://127.0.0.1:{cls.server.server_port}/'
        cls.playwright = sync_playwright().start()
        chromium = next((p for p in ['/usr/bin/chromium', '/opt/pw-browsers/chromium'] if Path(p).exists()), None)
        cls.browser = cls.playwright.chromium.launch(executable_path=chromium, args=['--no-sandbox'])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.playwright.stop()
        cls.server.shutdown(); cls.server.server_close(); cls.thread.join()

    def open(self, path='', width=1440, height=900, motion='no-preference'):
        self.context = self.browser.new_context(viewport={'width': width, 'height': height}, reduced_motion=motion, service_workers='block')
        self.context.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda route: route.abort())
        self.context.add_init_script("localStorage.setItem('jm:mode', '\"biasa\"')")
        self.addCleanup(self.context.close)
        page = self.context.new_page()
        self.errors = []
        page.on('pageerror', lambda e: self.errors.append(str(e)))
        page.goto(self.root + path)
        page.wait_for_function("document.querySelector('.win').classList.contains('settled')", timeout=15000)
        return page

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def on_player(self, page):
        return page.evaluate("document.querySelector('#pkDisc .pk-face.on .disc').dataset.slug")

    def test_home_is_one_device_and_picking_moves_the_record(self):
        for motion in ['no-preference', 'reduce']:
            with self.subTest(motion):
                page = self.open(motion=motion)
                for sel in ['#crate', '#pkDisc', '#scrub', '#pkGo', '#minWheel', '#tcForm']:
                    self.assertTrue(page.locator(sel).is_visible(), sel)
                self.assertFalse(page.locator('#pkCar').is_visible())
                self.assertFalse(page.locator('#tsPlay').is_visible())
                page.wait_for_function("!document.querySelector('.crate').classList.contains('enter')")
                nxt = page.evaluate("[...document.querySelectorAll('.crate .disc')].find(d => d.style.getPropertyValue('--i') === '1').dataset.slug")
                self.assertNotEqual(self.on_player(page), nxt)
                box = page.locator('#pkDisc').bounding_box()
                page.mouse.click(box['x'] - 30, box['y'] + box['height'] / 2)
                self.assertEqual(self.on_player(page), nxt)
                self.assertTrue(page.url.endswith('#pilih-' + nxt), page.url)
                page.wait_for_function("!document.querySelector('#pkDisc').classList.contains('travel')")
                self.assertTrue(page.locator('#pkDisc .pk-flip').is_visible())
                page.wait_for_timeout(400)
                # piringan di pemutar menutup tepat tempat piringan tumpukan mendarat
                d = page.evaluate("(() => { const a = document.querySelector('.crate .disc.top').getBoundingClientRect(), b = document.querySelector('#pkDisc').getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width - b.width].map(Math.abs); })()")
                self.assertLess(max(d), 1.5, d)

    def test_links_open_their_own_record_side_and_chapter(self):
        page = self.open('#pilih-interlude~4')
        self.assertEqual(self.on_player(page), 'interlude')
        self.assertIn('4', page.locator('.pk-chmid').inner_text())
        page.evaluate("location.hash = 'pilih-terlambat-satu-menit:b'")
        page.wait_for_function("document.querySelector('#pkDisc .pk-face.on .disc').dataset.slug === 'terlambat-satu-menit'")
        page.wait_for_timeout(300)
        self.assertTrue(page.url.endswith(':b'), page.url)
        self.assertEqual(page.locator('.pk-sides [aria-selected="true"]').inner_text().strip()[:6], 'Sisi B')
        # mengubah ukuran jendela tidak menukar piringan
        page.set_viewport_size({'width': 1300, 'height': 820})
        page.wait_for_timeout(500)
        self.assertEqual(self.on_player(page), 'terlambat-satu-menit')

    def test_minutes_change_the_record(self):
        page = self.open(motion='reduce')
        page.focus('#minWheel'); page.keyboard.press('End')
        top = page.evaluate("document.querySelector('.crate .disc.top').dataset.slug")
        self.assertEqual(self.on_player(page), top)

    def test_reading_and_coming_back_keeps_the_record(self):
        page = self.open('#pilih-paid-in-full')
        page.click('#pkGo')
        page.wait_for_function("document.querySelector('.win').dataset.view === 'baca'")
        page.wait_for_function("!document.querySelector('.disc-terbang')", timeout=4000)
        page.click('#rdBack')
        page.wait_for_function("document.querySelector('.win').dataset.view === 'pilih'")
        self.assertEqual(self.on_player(page), 'paid-in-full')

    def test_everything_fits(self):
        for w, h in [(1160, 640), (1280, 720), (1440, 900), (1920, 1080), (2560, 1300)]:
            with self.subTest((w, h)):
                page = self.open('#pilih-yang-tidak-pernah-dibacakan', w, h, 'reduce')
                r = page.evaluate("""() => { const b = s => document.querySelector(s).getBoundingClientRect(); const s = b('#thSheet'), v = b('#vPilih'), t = b('#thTitle'), d = b('#pkDisc'), p = b('#tsSheet');
                  return { same: [s.left - v.left, s.top - v.top, s.right - v.right, s.bottom - v.bottom].map(Math.abs), title: t.bottom - d.top, panel: document.querySelector('#tsSheet').scrollHeight - document.querySelector('#tsSheet').clientHeight,
                    paper: b('.ts-grid .tc-cell:last-child').bottom - p.bottom, scrubGo: b('#scrub').right - b('#pkListen').left, titleScrub: b('#pkTitle').right - b('#scrub').left, body: document.documentElement.scrollWidth - innerWidth, ticks: b('#scTicks').width }; }""")
                self.assertLess(max(r['same']), 1, r)
                self.assertGreater(r['ticks'], 110, r)
                for k in ['title', 'panel', 'paper', 'scrubGo', 'titleScrub', 'body']:
                    self.assertLessEqual(r[k], 1, (k, r))

    def test_phone_and_tablet_keep_their_own_layout(self):
        for w, h in [(390, 844), (1100, 800)]:
            with self.subTest(w):
                page = self.open('', w, h, 'reduce')
                self.assertFalse(page.evaluate("document.querySelector('.win').classList.contains('dek')"))
                self.assertFalse(page.locator('#pkDisc').is_visible())
                page.click('.disc.top')
                page.wait_for_function("document.querySelector('.win').dataset.view === 'pilih'")
                self.assertTrue(page.locator('#pkCar').is_visible())
                self.assertFalse(page.locator('#crate').is_visible())


if __name__ == '__main__':
    unittest.main(verbosity=2)
