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

    def go(self, page, view):
        page.locator(f'.pill [data-go="{view}"]').click()
        page.wait_for_function(f"document.querySelector('.win').dataset.view === '{view}'")

    def test_every_page_sits_inside_the_same_device(self):
        boxes = """() => { const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }; return [r('#thSheet'), r('.turn-setup'), r('.viewpill')]; }"""
        page = self.open()
        page.wait_for_timeout(1200)
        home = page.evaluate(boxes)
        for view, sheet, panel in [('album', '.rak', '#rkPanel'), ('katalog', '.peti', '#ktPanel'), ('tentang', '.pf-dek', '#pfPanel'), ('sapa', None, None)]:
            with self.subTest(view):
                self.go(page, view)
                page.wait_for_timeout(500)
                self.assertEqual(page.evaluate(boxes), home)
                self.assertTrue(page.locator('#thTitle').is_visible())
                for sel in ['#crate', '#minWheel', '#pkDisc']:
                    self.assertFalse(page.locator(sel).is_visible(), sel)
                if not sheet: continue
                a, b = [page.locator(q).bounding_box() for q in (sheet, panel)]
                self.assertLessEqual(abs(a['x'] - home[0][0]), 1); self.assertLessEqual(abs(a['x'] + a['width'] - home[0][2]), 1)
                self.assertLessEqual(abs(b['x'] - home[1][0]), 1); self.assertLessEqual(abs(b['x'] + b['width'] - home[1][2]), 1)
        self.go(page, 'putar')
        self.assertTrue(page.locator('#pkGo').is_visible())

    def test_the_shelf_opens_one_album_at_a_time(self):
        for motion in ['no-preference', 'reduce']:
            with self.subTest(motion):
                page = self.open('#album-koda', motion=motion)
                self.assertEqual(page.locator('.rk-it.on').get_attribute('data-rak'), 'koda')
                self.assertEqual(page.locator('#rkPanel [data-track]').count(), 2)
                page.locator('.rk-it.on').focus()
                page.keyboard.press('ArrowLeft')
                now = page.locator('.rk-it.on').get_attribute('data-rak')
                self.assertNotEqual(now, 'koda')
                self.assertEqual(page.evaluate('location.hash'), f'#album-{now}')
                self.assertEqual(page.evaluate('document.activeElement.dataset.rak'), now)
                page.locator('#rkPanel [data-track="1"]').click()
                page.wait_for_function("document.querySelector('.win').dataset.view === 'baca'")

    def test_the_crate_flips_filters_and_plays(self):
        for motion in ['no-preference', 'reduce']:
            with self.subTest(motion):
                page = self.open('#katalog', motion=motion)
                page.wait_for_function("!document.querySelector('.kr').classList.contains('masuk')")
                front = lambda: page.locator('.kr-s.on').get_attribute('data-peti')
                total, first = page.locator('.kr-s').count(), front()
                page.locator('.kr-s.on').focus()
                page.keyboard.press('ArrowDown'); page.keyboard.press('ArrowDown')
                self.assertNotEqual(front(), first)
                self.assertEqual(page.locator('.kr-s.lewat').count(), 2)
                page.keyboard.press('Home')
                self.assertEqual(front(), first)
                page.locator('[data-kt-cat="puisi"]').click()
                self.assertLess(page.locator('.kr-s').count(), total)
                page.locator('#ktQ').fill('zzzz')
                page.wait_for_selector('.kr-kosong', state='visible')
                self.assertEqual(page.evaluate('document.activeElement.id'), 'ktQ')
                page.locator('[data-kt-reset]').click()
                self.assertEqual(page.locator('.kr-s').count(), total)
                page.locator('[data-kt-lens="peta"]').click()
                self.assertEqual(page.locator('.kt-pt').count(), total)
                page.locator('[data-kt-lens="rak"]').click()
                slug = front()
                page.locator('#krAksi [data-kt-play]').click()
                page.wait_for_function(f"location.hash.startsWith('#pilih-{slug}')")
                page.wait_for_function(f"document.querySelector('#pkDisc .pk-face.on .disc')?.dataset.slug === '{slug}'")
                self.assertTrue(page.locator('#pkGo').is_visible())
                page.wait_for_function("!document.querySelector('.rec-terbang')")

    def test_the_profile_arm_follows_the_panel(self):
        page = self.open('#tentang')
        page.wait_for_selector('.pf-disc.needle')
        arm = "parseFloat(getComputedStyle(document.querySelector('.pf-disc')).getPropertyValue('--arm'))"
        a = page.evaluate(arm)
        page.locator('[data-bab]').last.click()
        page.wait_for_function("document.querySelector('.pf-bab button:last-child').getAttribute('aria-selected') === 'true'")
        self.assertNotEqual(page.evaluate(arm), a)

    def test_crossing_the_width_swaps_the_layout_of_every_page(self):
        page = self.open('#katalog')
        self.assertEqual(page.locator('.kt-row').count(), 0)
        page.set_viewport_size({'width': 900, 'height': 900})
        page.wait_for_selector('.kt-row'); self.assertEqual(page.locator('.kr-s').count(), 0)
        page.set_viewport_size({'width': 1440, 'height': 900})
        page.wait_for_selector('.kr-s.on'); self.assertEqual(page.locator('.kt-row').count(), 0)
        for h, phone, deck in [('album', '.al-card', '.rk-it.on'), ('tentang', '.pf-hero .pf-name', '#pfPanel')]:
            page.evaluate(f"location.hash = '{h}'"); page.wait_for_selector(deck)
            page.set_viewport_size({'width': 900, 'height': 900}); page.wait_for_selector(deck, state='detached')
            page.wait_for_selector(phone)
            page.set_viewport_size({'width': 1440, 'height': 900}); page.wait_for_selector(deck)

    def test_nothing_collides_in_a_short_window(self):
        page = self.open('#tentang', width=1160, height=640)
        page.wait_for_selector('.pf-disc.needle')
        r = page.evaluate("""() => { const b = s => document.querySelector(s).getBoundingClientRect(); const t = b('#thTitle').bottom; return [b('.pf-stats').top - t, b('.pf-bab').top - t]; }""")
        self.assertTrue(all(x >= -4 for x in r), r)
        page.evaluate("location.hash = 'sapa'"); page.wait_for_selector('#tkGreet .ava-in')
        r = page.evaluate("""() => { const b = s => document.querySelector(s).getBoundingClientRect(); return [b('#tkGreet').top - b('.tk-card').top, b('.tk-chips').top - b('#tkGreet').bottom]; }""")
        self.assertTrue(all(x >= -2 for x in r), r)


if __name__ == '__main__':
    unittest.main(verbosity=2)
