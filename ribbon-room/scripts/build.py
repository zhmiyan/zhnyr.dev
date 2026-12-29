"""Create a portable, self-contained client from only the allowlisted inputs."""
from pathlib import Path
import base64
import json
import re
import subprocess

root = Path(__file__).resolve().parents[1]
client = root / 'client'
out = root / 'dist'
out.mkdir(exist_ok=True)

def embed(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode((client/path).read_bytes()).decode()

images = {name: embed('art/'+name+'.webp','image/webp') for name in
          ['hair','tops','bottoms','shoes','bows','pals','mask','room','places',
           'river','crest','walk','market','ren0','ren1','leo0','leo1',
           'ren2','ren3','leo2','leo3','mini0','mini1','mini2','mini3',
           'flowers','platform','train','shore','hill','dome','roof','jewels',
           'ren4','ren5','leo4','leo5','mini4','mini5',
           'tailor','pleats','steps','day','gala','weave','display',
           'treats','cups','scoops','parlor','drizzle','afterglow',
           'ren6','ren7','leo6','leo7','mini6','mini7',
           'ren8','ren9','leo8','leo9','mini8','mini9','pier','arcade','fireworks','tickets']}
modules = []
for name in ['core/studio.js','core/coast.js','core/stars.js','core/cafe.js','core/booth.js','core/pier.js','core/date.js','client/observatory.js','client/art.js','client/counter.js','client/booth.js','client/story.js','client/album.js','client/app.js']:
    path = root / name
    subprocess.run(['node','--check',str(path)],check=True)
    modules.append(re.sub('^import .*?;$','',path.read_text(),flags=re.M))
script = '\n'.join(modules)
subprocess.run(['node','--input-type=module','--check'],input=script,text=True,check=True)
licenses = '\n'.join((client/name).read_text() for name in
                     ['fraunces-OFL.txt','nunito-OFL.txt','cormorant-OFL.txt','caveat-OFL.txt','lucide-license.txt'])
contents = (client/'index.html').read_text()
version = json.loads((root/'package.json').read_text())['version']
for key, text in [('VERSION',version),('CSS',(client/'game.css').read_text()+(client/'story.css').read_text()+(client/'sea.css').read_text()+(client/'stars.css').read_text()+(client/'atelier.css').read_text()+(client/'cafe.css').read_text()+(client/'booth.css').read_text()),
                  ('CHAPTERFONT',embed('cormorant.woff2','font/woff2')),
                  ('NOTEFONT',embed('caveat.woff2','font/woff2')),('ICONS',(client/'icons.svg').read_text()),
                  ('LICENSES',licenses),('IMAGES',json.dumps(images)),('MODULES',script),
                  ('TITLEFONT',embed('fraunces.woff2','font/woff2')),('BODYFONT',embed('nunito.woff2','font/woff2')),
                  ('LOGO',embed('art/ribbon.png','image/png'))]:
    assert '@@'+key+'@@' in contents, key
    contents = contents.replace('@@'+key+'@@',text)
assert '@@' not in contents
(out/'index.html').write_text(contents)
if (client/'preview.jpg').exists():
    (out/'preview.jpg').write_bytes((client/'preview.jpg').read_bytes())
print('Built', out/'index.html', (out/'index.html').stat().st_size, 'bytes')