"""Deterministic preset harness: fixed viewport/DPR, quality, camera stops and
settle time; one labelled contact sheet. Usage: preset_sheet.py OUTDIR [presets...]"""
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
import os
import sys, pathlib, json
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
presets = sys.argv[2:] or ["base", "dusk", "lamplit", "golden", "contrast", "soft"]
stops = [("entrance", 0.0), ("doors", 0.25), ("hall", 0.36), ("water", 0.5), ("mandapam", 0.66), ("invite", 0.9)]
log = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless=False)
    for name in presets:
        pg = b.new_page(viewport=({'width':390,'height':844} if os.environ.get('MOBILE') else {'width': 960, 'height': 600}), device_scale_factor=1)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
        pg.goto(f'http://127.0.0.1:5173/?preset={name}&quality=high', wait_until='commit')
        pg.wait_for_function('document.querySelector("#loading")?.classList.contains("ready")', timeout=120000)
        pg.wait_for_timeout(2500)
        for label, s in stops:
            pg.evaluate(f'(()=>{{const j=document.querySelector("#journey")||document.scrollingElement;j.style.scrollBehavior="auto";j.scrollTop={s}*(j.scrollHeight-j.clientHeight)}})()')
            pg.wait_for_timeout(2200)
            pg.screenshot(path=str(out / f'{name}-{label}.png'))
        log[name] = errs; pg.close()
    b.close()
(out / 'log.json').write_text(json.dumps(log, indent=1))
W, H = 320, 200
sheet = Image.new('RGB', (90 + W * len(stops), 20 + H * len(presets)), (20, 16, 12))
d = ImageDraw.Draw(sheet)
for j, (label, _) in enumerate(stops): d.text((90 + j * W + 4, 4), label, fill=(240, 210, 150))
for i, name in enumerate(presets):
    d.text((4, 20 + i * H + H // 2), name, fill=(240, 210, 150))
    for j, (label, _) in enumerate(stops):
        sheet.paste(Image.open(out / f'{name}-{label}.png').convert('RGB').resize((W, H)), (90 + j * W, 20 + i * H))
sheet.save(out / 'sheet.jpg', quality=82)
print({k: len(v) for k, v in log.items()})
