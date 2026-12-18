"""Run production mobile invitation controls with deliberately unsupported WebGL.
The 3D scene itself is verified separately using doorway-profile.py."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import argparse, functools, threading, json
parser=argparse.ArgumentParser()
parser.add_argument('--chrome',required=True)
parser.add_argument('--output',default='reconstruction-smoke')
args=parser.parse_args()
dest=Path(args.output);dest.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
report=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chrome,args=['--no-sandbox'])
    for w,h in [(390,844),(320,568)]:
        p=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'])
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
        p.goto(f'http://127.0.0.1:{server.server_port}/')
        p.wait_for_selector('#loading',state='hidden',timeout=90000)
        assert not p.locator('canvas').is_visible()
        for i in range(8):
            if i:p.click('#advance')
            p.wait_for_selector(f'body[data-page="{i}"]')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if i==3:
                p.click('#story');assert p.locator('dialog[open] article').count()==1
                assert '01 / 03' in p.locator('.memory-index').inner_text()
                p.click('.memory-next');assert '02 / 03' in p.locator('.memory-index').inner_text()
                p.keyboard.press('Escape')
            if i==6:
                assert p.locator('.paper').is_visible()
                assert p.locator('.invite-venue').inner_text().find('KSB Royal Palace')>=0
                p.screenshot(path=str(dest/f'{w}-invitation.jpg'),quality=85)
                p.click('[data-event="1"]');p.click('#lang')
                assert p.locator('html').get_attribute('lang')=='ta'
                with p.expect_download() as download:p.click('#calendar')
                assert download.value.suggested_filename=='wedding.ics'
                p.click('#share')
        p.fill('textarea','A wonderful life together');p.click('#next')
        assert p.evaluate('localStorage.getItem("thirunaal-wish")')=='A wonderful life together'
        p.screenshot(path=str(dest/f'{w}-blessings.jpg'),quality=85)
        p.click('#skip');p.wait_for_selector('body[data-page="0"]')
        p.click('#skip');p.wait_for_selector('body[data-page="6"]')
        p.click('#sound');p.click('#sound')
        assert not errors,errors
        report.append({'viewport':[w,h],'fallback':True,'chapters':8,'translation':True,'calendar':True,'story':True,'share_clicked':True,'local_blessing':True,'no_horizontal_overflow':True,'errors':errors})
        p.close()
    browser.close()
(dest/'report.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
server.shutdown()
