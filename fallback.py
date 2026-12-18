"""Capture clean stills of the actual temple for WebGL-disabled browsers."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import os, io
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--enable-unsafe-swiftshader','--no-sandbox'])
    p=b.new_page(viewport={'width':1060,'height':930},reduced_motion='reduce')
    p.goto(Path('dist/index.html').resolve().as_uri())
    p.wait_for_selector("#loading",state="hidden",timeout=120000)
    assert p.locator('canvas').is_visible()
    p.add_style_tag(content='#film{opacity:0}')
    for i in range(9):
        if 0<i<8:
            p.keyboard.press('ArrowRight')
            p.wait_for_selector('body[data-page="%d"]'%i)
        if i==8:
            p.click('#next')
            p.wait_for_selector('body.lit')
        image=Image.open(io.BytesIO(p.screenshot()))
        image.save('pose%d.webp'%i,quality=77)
