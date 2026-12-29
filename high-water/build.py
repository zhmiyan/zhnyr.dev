"""Build the single-file player and social card. No runtime fetches."""
from pathlib import Path
from base64 import b64encode
import os,sys,json,subprocess as sp
os.chdir(Path(__file__).parent)
art=Path('art');dist=Path('dist');dist.mkdir(exist_ok=True)
def encode(p):return b64encode(Path(p).read_bytes()).decode('ascii')
sp.run([sys.executable,'compile.py'],check=True)
if not Path('build/sound.mp3').exists() or '--score' in sys.argv:
    sp.run([sys.executable,'score.py'],check=True)
scripts=[Path('src/film.js'),Path('src/watch.js')]
for js in [*scripts,*Path('test').glob('*.cjs'),Path('export.cjs')]:sp.run(['node','--check',str(js)],check=True)
page=Path('index.src.html').read_text().replace('@@STYLE@@',Path('src/style.css').read_text())
for name in ['cormorant','plex']:page=page.replace(f'@@{name.upper()}@@',encode(art/f'{name}.woff2'))
page=page.replace('@@SCRIPTS@@','\n'.join(js.read_text() for js in scripts))
page=page.replace('@@LICENSES@@','\n'.join(f.read_text() for f in sorted(art.glob('*-OFL.txt'))).replace('--','—'))
media={f.stem:encode(f) for f in sorted(art.glob('*.webp'))}
assert len(media)==13
media.update(wasm=encode('build/tide.wasm'),score=encode('build/sound.mp3'))
page=page.replace('@@MEDIA@@',json.dumps(media,separators=(',',':')))
assert '@@' not in page
(dist/'index.html').write_text(page)
print('Self-contained player:',(dist/'index.html').stat().st_size,'bytes')
sp.run(['node','export.cjs'],check=True)
