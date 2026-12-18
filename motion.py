from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 p.set_default_timeout(90000)
 p.on('pageerror',lambda e: print(e))
 p.add_init_script("""window.stats=[0,0];const proto=WebGL2RenderingContext.prototype;
 for(const k of ['drawElementsInstanced','drawArraysInstanced','drawElements','drawArrays']){
 const orig=proto[k];proto[k]=function(...a){stats[0]++; stats[1]+=(k.includes('Elements')?a[1]:a[2])*(k.includes('Instanced')?a.at(-1):1);return orig.apply(this,a)}}""")
 p.goto(Path(sys.argv[1]).resolve().as_uri())
 p.wait_for_selector("#loading",state="hidden",timeout=120000)
 def sample():
  print(p.evaluate("""async()=>{let step=()=>new Promise(requestAnimationFrame);await step();window.stats=[0,0];let t=performance.now();for(let j=0;j<6;j++)await step();return [document.body.dataset.page,Math.round((performance.now()-t)/6),Math.round(stats[0]/6),Math.round(stats[1]/18)]}"""),flush=True)
 sample()
 p.mouse.move(185,400);p.mouse.wheel(0,1840)
 p.wait_for_selector('body[data-page="2"]')
 sample()
 p.keyboard.press('ArrowRight')
 p.wait_for_selector('body[data-page="3"]')
 sample()
