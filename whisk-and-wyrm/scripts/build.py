"""Pack only browser assets into a single, offline-capable HTML file."""
from pathlib import Path
from base64 import b64encode
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
CLIENT = ROOT / 'client'
ASSETS = CLIENT / 'assets'
TYPES = {'.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'}


def embed(m):
    asset = ASSETS / m[1]
    return 'data:' + TYPES[asset.suffix] + ';base64,' + b64encode(asset.read_bytes()).decode()


def build():
    scripts = [ROOT / 'core/town.js', ROOT / 'core/crossing.js', ROOT / 'core/commons.js', ROOT / 'core/wish.js', ROOT / 'core/rail.js', ROOT / 'core/nest.js', ROOT / 'core/tide.js', ROOT / 'core/bakery.js', CLIENT / 'book.js', CLIENT / 'effects.js', CLIENT / 'slots.js', CLIENT / 'festival.js', CLIENT / 'rail.js', CLIENT / 'hollow.js', CLIENT / 'cove.js', CLIENT / 'game.js']
    for path in scripts:
        subprocess.run(['node', '--check', path], check=True)
    source = (CLIENT / 'index.src.html').read_text()
    css = '\n'.join((CLIENT / name).read_text() for name in ['game.css', 'shift.css', 'responsive.css', 'crossing.css', 'village.css', 'festival.css', 'rail.css', 'hollow.css', 'cove.css'])
    source = source.replace('@@CSS@@', css)
    source = source.replace('@@JS@@', '\n'.join(p.read_text() for p in scripts))
    source = source.replace('@@OFL@@', '\n'.join(p.read_text() for p in sorted(ASSETS.glob('*-OFL.txt'))))
    source = re.sub(r'@@([a-zA-Z0-9-]+\.\w+)@@', embed, source)
    if '@@' in source:
        raise ValueError('Unresolved embed')
    for script in re.findall(r'<script>(.*?)</script>', source, re.S):
        subprocess.run(['node','--check','-'], input=script, text=True, check=True)
    html = ROOT / 'dist/index.html'
    html.parent.mkdir(exist_ok=True)
    html.write_text(source)
    print('Packed',html.stat().st_size,'bytes')


if __name__ == '__main__':
    build()