from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--no-sandbox'])
 for w,h in [(360,740),(390,844),(1440,900)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<700,has_touch=w<700,reduced_motion="reduce")
  p.add_init_script('HTMLCanvasElement.prototype.getContext=()=>null')
  p.goto(Path("dist/index.html").resolve().as_uri())
  p.wait_for_selector("#loading",state="hidden",timeout=120000)
  def verify():
   state=p.evaluate('''()=>[scrollY,document.documentElement.scrollHeight-innerHeight,document.querySelector("#film").getBoundingClientRect().top,document.querySelector("#journey").scrollTop]''')
   print(w,state,flush=True)
   assert state[:3]==[0,0,0]
   return state[3]
  assert verify()==0
  if w<700:
   session=p.context.new_cdp_session(p)
   for i,y in enumerate([580,510,430,340,240,140,None]):
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd' if not y else 'touchMove' if i else 'touchStart',touchPoints=[dict(x=160,y=y)] if y else []))
    p.wait_for_timeout(40)
  else:
   p.mouse.move(710,450);p.mouse.wheel(0,540)
  p.wait_for_timeout(450)
  assert verify()>0
  p.keyboard.press("Home");p.wait_for_timeout(80);assert verify()==0
  p.keyboard.press("PageDown");p.wait_for_selector('body[data-page="1"]')
  p.keyboard.press("ArrowUp");p.wait_for_selector('body[data-page="0"]')
  p.click("#skip");p.wait_for_selector(".paper");verify()
  p.click('#story');p.keyboard.press('Escape');verify()
  p.keyboard.press('End');p.wait_for_selector('textarea');verify()
  p.close()
