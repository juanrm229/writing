"""Menyusun naskah.json untuk prototipe dari content/works.json: python3 prototipe/buat-naskah.py

Tiap karya hanya dibawa sisi A atau bab pertamanya, supaya beranda ringan. Naskah asli tidak disentuh.
"""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
JENIS = {c['id']: c['label'] for c in json.loads((ROOT / 'content/site.json').read_text())['categories']}
KATA_PER_MENIT = 170


def kutip(x):
    x = re.sub(r'(^|[\s(\[{—–-])"', r'\1“', x).replace('"', '”')
    return re.sub(r"(^|[\s(\[{—–-])'", r'\1‘', x).replace("'", '’')


def kata(ps):
    return sum(len(p.split()) for p in ps)


def bernomor(bab):
    """Prolog dan epilog tidak dihitung kalau bab lainnya bernomor, sama seperti di situs."""
    return sum(bool(re.match(r'\d+\s*[—–-]', c.get('title') or '')) for c in bab) or len(bab)


rows = []
for w in json.loads((ROOT / 'content/works.json').read_text()):
    if w.get('draft'):
        continue
    bab = [c for c in w.get('chapters') or [] if c.get('body')]
    isi = bab[0]['body'] if bab else w.get('body') or []
    semua = kata(p for c in bab for p in c['body']) if bab else kata(isi)
    if not isi:
        continue
    rows.append({
        'slug': w['slug'], 'judul': kutip(w['title']), 'jenis': JENIS.get(w['cat'], ''), 'puisi': w['form'] == 'puisi',
        'tanggal': w['date'], 'menit': max(1, round(semua / KATA_PER_MENIT)), 'lang': w.get('lang', 'id'),
        'bab': bernomor(bab), 'judulBab': kutip(bab[0].get('title') or '') if bab else '',
        'interaktif': (w.get('experience') or '').replace('index.html', ''),
        'baris': kutip(w.get('line') or ''), 'isi': [kutip(p.strip()) for p in isi if p.strip()],
    })
out = ROOT / 'prototipe/naskah.json'
out.write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n')
print(len(rows), 'karya,', out.stat().st_size // 1024, 'KB')
