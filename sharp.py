from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--enable-unsafe-swiftshader','--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True,reduced_motion="reduce")
 p.set_default_timeout(120000)
 p.on("pageerror",lambda e: print(e))
 def check(w,h):
  size=p.evaluate("""()=>{const g=document.querySelector('canvas').getContext("webgl2");return [g.drawingBufferWidth,g.drawingBufferHeight,g.getContextAttributes().antialias]}""")
  print(size,flush=True)
  assert size[:2]==[w,h]
 p.route('https://test.invalid/WeddingWebsite/**',lambda route:route.fulfill(path='dist/index.html',content_type='text/html'))
 p.goto('https://test.invalid/WeddingWebsite/',timeout=120000)
 p.wait_for_selector("#loading",state="hidden",timeout=120000)
 check(1170,2532)
 p.click('#quality')
 check(1774,3840)
 assert 'quality=4k' in p.url
 p.screenshot(path='../portrait-4k.png')
 p.set_viewport_size({'width':360,'height':640})
 p.wait_for_function("document.querySelector('canvas').height===3840 && document.querySelector('canvas').width===2160")
 check(2160,3840)
 p.set_viewport_size({'width':640,'height':360})
 p.wait_for_function("document.querySelector('canvas').width===3840")
 check(3840,2160)
 p.click('#quality')
 check(1920,1080)
 assert 'quality=4k' not in p.url
