"""Production-browser QA using real scroll events, no teleport or instrumented camera."""
import pathlib, json, threading, functools, time, argparse, base64
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
pa=argparse.ArgumentParser();pa.add_argument('build');pa.add_argument('--output',required=True);pa.add_argument('--chrome',required=True);pa.add_argument('--width',type=int,default=240);pa.add_argument('--height',type=int,default=520);args=pa.parse_args()
p=pathlib.Path(args.build).resolve();out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(p.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chrome,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':args.width,'height':args.height},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
 page.add_init_script("""window.qa={milestones:[],draws:0,compile:0,link:0,frames:[]};let q=window.qa;
 new MutationObserver(()=>{let e=document.querySelector('#progress-track');if(e){let n=Number(e.getAttribute('aria-valuenow'));if(q.milestones.at(-1)!==n)q.milestones.push(n)}}).observe(document,{subtree:true,attributes:true,attributeFilter:['aria-valuenow']});
 for(let [n,k] of [['drawElements','draws'],['drawElementsInstanced','draws'],['drawArrays','draws'],['drawArraysInstanced','draws'],['compileShader','compile'],['linkProgram','link']]){let p=WebGL2RenderingContext.prototype,o=p[n];p[n]=function(...a){q[k]++;return o.apply(this,a)}}""")
 page.goto('http://127.0.0.1:%s/%s'%(server.server_port,p.name),wait_until='domcontentloaded',timeout=120000)
 try:page.screenshot(path=str(out/'loader.jpg'),quality=85,timeout=30000)
 except Exception as e:print('loader screen unavailable',str(e)[:120],flush=True)
 page.wait_for_selector('#loading',state='hidden',timeout=240000)
 print('loaded',page.evaluate('qa.milestones'),errors,flush=True)
 data=page.evaluate("document.querySelector('body>canvas').toDataURL('image/jpeg',.88)");(out/'entrance.jpg').write_bytes(base64.b64decode(data.split(',',1)[1]))
 result=page.evaluate("""async()=>{const j=document.querySelector('#journey'),h=j.scrollHeight-j.clientHeight;
 const q=window.qa, rows=[];let start=performance.now(),prev=start,last=q.draws,sc=q.compile,sl=q.link;
 return await new Promise(resolve=>{function step(t){const ratio=Math.min(1,(t-start)/24000);
 const u=ratio<=.5?.18+ratio*2*.35:.53-(ratio-.5)*2*.35;
 j.scrollTop=u*h;rows.push({t:Math.round(t-start),ms:t-prev,u,draws:q.draws-last,compile:q.compile-sc,link:q.link-sl,width:document.querySelector('body>canvas').width,height:document.querySelector('body>canvas').height});
 prev=t;last=q.draws;sc=q.compile;sl=q.link;if(ratio<1)requestAnimationFrame(step);else resolve(rows);}requestAnimationFrame(step);});}""")
 print('continuous frames',len(result),flush=True);(out/'continuous.json').write_text(json.dumps(result,indent=2))
 for u in [.24,.33,.45,.58,.77]:
  page.evaluate("(u)=>{let j=document.querySelector('#journey');j.scrollTop=u*(j.scrollHeight-j.clientHeight)}",u)
  page.wait_for_timeout(1600)
  data=page.evaluate("document.querySelector('body>canvas').toDataURL('image/jpeg',.88)");(out/('scroll-%.2f.jpg'%u)).write_bytes(base64.b64decode(data.split(',',1)[1]))
  print('captured',u,flush=True)
 report={'viewport':[args.width,args.height],'samples':result,'milestones':page.evaluate('qa.milestones'),'errors':errors}
 (out/'report.json').write_text(json.dumps(report,indent=2))
 print(report,flush=True);b.close()
server.shutdown()
