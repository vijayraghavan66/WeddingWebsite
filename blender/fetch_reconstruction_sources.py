"""Retrieve pinned public CC0 sources; requires Pillow."""
import hashlib, json, sys, urllib.request
from pathlib import Path
from PIL import Image
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
sources=json.loads(Path(__file__).with_name('reconstruction-sources.json').read_text())
for name, source in sources.items():
    dest=out/name
    if not dest.exists() or hashlib.sha256(dest.read_bytes()).hexdigest()!=source['sha256']:
        req=urllib.request.Request(source['url'],headers={'User-Agent':'Mozilla/5.0'})
        dest.write_bytes(urllib.request.urlopen(req,timeout=90).read())
    if hashlib.sha256(dest.read_bytes()).hexdigest()!=source['sha256']:
        raise ValueError('Source changed: '+name)
    if dest.suffix=='.jpg':
        im=Image.open(dest).convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
        if name=='rough_wood-Diffuse.jpg':
            im=im.point([int(i*k) for k in (.73,.49,.30) for i in range(256)])
        im.save(dest.with_name(dest.stem+'-web.jpg'),quality=82,optimize=True)
