from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--enable-unsafe-swiftshader','--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='no-preference' if '--motion' in sys.argv else 'reduce')
 p.set_default_timeout(120000)
 p.add_init_script("""window.counts=[0,0,0];let g=WebGL2RenderingContext.prototype;
 for(let [n,i] of [['drawElementsInstanced',0],['drawElements',0],['drawArrays',0],['compileShader',1],['linkProgram',2]]){const old=g[n];g[n]=function(...a){counts[i]++;return old.apply(this,a)}}""")
 p.on("pageerror",lambda e:print("PAGE ERROR",e,flush=True))
 p.goto(Path(sys.argv[1]).resolve().as_uri(),timeout=120000)
 p.wait_for_selector("#loading",state="hidden",timeout=120000)
 for x in [.25,.265,.28,.295,.31,.333,.39]:
  print(p.evaluate("""async u=>{const j=document.querySelector('#journey');window.counts=[0,0,0];let start=performance.now();j.scrollTop=u*(j.scrollHeight-j.clientHeight);for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);return [u,Math.round(performance.now()-start),...counts]}""",x),flush=True)
