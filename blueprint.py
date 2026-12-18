from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--enable-unsafe-swiftshader','--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
 p.add_init_script("""window.milestones=[];
 new MutationObserver(()=>{let el=document.querySelector('#progress-track');if(el){const n=Number(el.getAttribute('aria-valuenow'));if(milestones.at(-1)!==n)milestones.push(n)}}).observe(document,{attributes:true,subtree:true,attributeFilter:['aria-valuenow']})""")
 p.goto(Path('dist/index.html').resolve().as_uri(),timeout=120000)
 p.screenshot(path='../blueprint-mobile.png',timeout=120000)
 p.wait_for_selector('#loading',state='hidden',timeout=120000)
 print("milestones",p.evaluate('milestones'),flush=True)
 assert p.evaluate('milestones.includes(68)&&milestones.includes(83)&&milestones.at(-1)===100')
 assert p.locator('canvas').is_visible()
 for i in range(1,8):
  p.keyboard.press('ArrowRight')
  p.wait_for_selector(f'body[data-page="{i}"]',timeout=120000)
  if i in [3,4,5,6]:p.screenshot(path=f'../water-{i}.jpg',timeout=120000)
 print("errors",errors,flush=True)
 assert not errors
