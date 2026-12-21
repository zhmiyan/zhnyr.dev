"""Build each standalone presentation without network requests or npm."""
import argparse
from base64 import b64encode
from pathlib import Path
import re
import subprocess

HERE = Path(__file__).resolve().parent
PIXEL = 'supernova-rose/pixel'
SITES = ('supernova-rose', PIXEL, 'counter')
MIME = {'.webp': 'image/webp', '.woff2': 'font/woff2'}


def build(site):
    folder = HERE.parent / site
    shell = folder.parent if site == PIXEL else folder
    assets = shell / 'assets'
    page = (shell / 'index.src.html').read_text()
    css = (shell / 'style.css').read_text()
    scripts = [HERE / 'fullscreen.js']
    if site == PIXEL:
        # Share the music, controls and accessible shell, not the 3-D renderer.
        scripts.append(shell / 'music.js')
        page = page.replace('October Rose', 'October Rose · Pixel')
        page = page.replace('A rose of soft red numbers', 'A pixel rose of red numbers')
        page = re.sub(r'supernova-rose/preview\.jpg[^" ]*',
                      'supernova-rose/pixel/preview.jpg?v=1', page)
        css += '\n' + (folder / 'style.css').read_text()
    scripts.extend(sorted(folder.glob('*.js')))
    for source in scripts:
        subprocess.run(['node', '--check', source], check=True)
    js = '\n'.join(file.read_text() for file in scripts)
    licenses = '\n'.join(file.read_text() for file in sorted(assets.glob('*-OFL.txt')))
    page = page.replace('@@STYLE@@', css).replace('@@JS@@', js)
    page = page.replace('@@LICENSES@@', licenses)

    def embed(match):
        file = assets / match[1]
        if file.suffix == '.txt':
            return file.read_text().strip()
        return 'data:' + MIME[file.suffix] + ';base64,' + b64encode(file.read_bytes()).decode()

    page = re.sub(r'@@([\w-]+\.\w+)@@', embed, page)
    if '@@' in page:
        raise ValueError(f'Unresolved marker in {site}')
    out = folder / 'dist' / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(page)
    print(f'{site}: {out.stat().st_size:,} bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sites', nargs='*', help='Build only the named presentation(s)')
    for name in parser.parse_args().sites or SITES:
        if name not in SITES:
            parser.error(f'Unknown presentation: {name}')
        build(name)
