from playwright.sync_api import sync_playwright
from pathlib import Path
import os,shutil,tempfile,threading,functools,http.server
Path("../royal").mkdir(exist_ok=True)
# Serve dist/ over HTTP under the GitHub Pages subpath (file:// blocks module and asset loading).
root=Path(tempfile.mkdtemp());shutil.copytree('dist',root/'WeddingWebsite')
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
server.RequestHandlerClass.log_message=lambda *a:None
threading.Thread(target=server.serve_forever,daemon=True).start()
URL=os.getenv("SMOKE_URL") or f"http://127.0.0.1:{server.server_address[1]}/WeddingWebsite/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--enable-unsafe-swiftshader','--no-sandbox'])
    errors=[]
    for w,h in [(390,844),(360,740),(1440,900),(320,568)]:
        p=browser.new_page(has_touch=w<700,is_mobile=w<700,viewport={'width':w,'height':h},reduced_motion='reduce',permissions=['clipboard-write','clipboard-read'])
        p.on("pageerror",lambda error:errors.append(str(error)))
        p.on("console",lambda msg:errors.append(msg.text[:500]) if msg.type=="error" and w!=320 else None)
        if w==320:p.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
        p.goto(URL)
        p.wait_for_selector("#loading",state="hidden",timeout=120000)
        assert p.locator('canvas').is_visible()==(w!=320)
        for i in range(8):
            if i:p.click('#advance')
            p.wait_for_selector(f'body[data-page="{i}"]')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if w>320:p.screenshot(path=f'../royal/{w}-{i}.jpg',quality=89)
            if i==3:
                p.click('#story');assert p.locator('dialog[open] article').count()==1
                assert '01 / 03' in p.locator('.memory-index').inner_text()
                p.click('.memory-next');assert '02 / 03' in p.locator('.memory-index').inner_text()
                p.keyboard.press('Escape')
            if i==6:
                assert p.locator(".rod").count()==2
                assert p.locator(".paper").is_visible()
                assert p.evaluate("document.querySelector('main').scrollWidth<=innerWidth")
                p.click('[data-event="1"]');p.click('#lang')
                with p.expect_download():p.click('#calendar')
                p.click('#share')
        p.fill('textarea','wish');p.click('#next')
        assert p.evaluate('localStorage.getItem("thirunaal-wish")')=='wish'
        if w>320:p.screenshot(path=f'../royal/{w}-8.jpg',quality=89)
        p.click('#skip');p.wait_for_selector('body[data-page="0"]')
        p.click('#skip');p.wait_for_selector('body[data-page="6"]')
        p.click('#sound');p.click('#sound')
        print(w,errors,flush=True)
        p.close()
    assert not errors
