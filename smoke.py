from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__("os").getenv("CHROME"),args=['--enable-unsafe-swiftshader','--no-sandbox'])
 for w,h in [(1440,900),(390,844),(320,568)]:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce' if w!=390 else 'no-preference',permissions=['clipboard-write','clipboard-read'])
  p.on('pageerror',lambda e: print('error',e))
  p.on('console',lambda m: print(m.text[:350]) if m.type=='error' else None)
  if w==320:p.add_init_script('HTMLCanvasElement.prototype.getContext=()=>null')
  p.goto(Path('dist/index.html').resolve().as_uri() if w==390 else 'http://localhost:8733/WeddingWebsite/')
  p.wait_for_selector('#next')
  print(w,p.evaluate('[performance.now(),document.querySelector("canvas").hidden]'))
  def shot(i):
   p.wait_for_timeout(2300 if w==390 else 650)
   assert p.evaluate('document.body.scrollWidth<=innerWidth')
   if w>320:p.screenshot(path=f'../{w}-{i}.jpg',quality=88)
  shot(0)
  click=p.click
  click('#next');shot(1);click("#view") if w>320 else None;shot(5);p.locator("#walk").press("ArrowRight") if w>320 else None;click("#view") if w>320 else None
  if w==390:print('RAF',p.evaluate('''async()=>{let t=performance.now();for(let i=0;i<12;i++)await new Promise(requestAnimationFrame);return 12000/(performance.now()-t)}'''))
  click('#sound');click('#sound');click('#next');shot(2)
  p.keyboard.press('ArrowRight');click('#back')
  for _ in range(3):click('#next')
  click('[data-event="1"]');click('#lang');shot(3)
  with p.expect_download():click('#calendar')
  click('#share');click('#next');p.fill('textarea','wish');click('#next');shot(4)
  assert p.evaluate('localStorage.getItem("thirunaal-wish")')=='wish'
  click('#home');click('#skip');click('[data-i="2"]');p.keyboard.press('Escape');assert p.locator('#calendar').count()
  p.close()
