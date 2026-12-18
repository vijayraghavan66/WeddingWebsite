"""Compare two production builds with real Chromium WebGL calls and rAF intervals."""
import argparse, json, pathlib, statistics, threading, functools, base64
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('builds',nargs='+')
parser.add_argument('--chrome',default=None)
parser.add_argument('--output',default='doorway-evidence')
parser.add_argument('--poses',action='store_true',help='Measure exact camera poses with the instrumented test builds')
parser.add_argument('--journey',action='store_true',help='Also capture all major journey chapters after the comparable doorway samples')
parser.add_argument('--no-images',action='store_true',help='Avoid synchronous canvas readback on slow software renderers')
args=parser.parse_args()
out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
init="""(() => {
 const c=window.profile={draws:0,triangles:0,compile:0,link:0,uploads:0};
 for(const [name,field] of [['drawElements','draws'],['drawElementsInstanced','draws'],['drawArrays','draws'],['drawArraysInstanced','draws'],['compileShader','compile'],['linkProgram','link'],['bufferSubData','uploads']]){
 const p=WebGL2RenderingContext.prototype, old=p[name];if(!old)continue;
 p[name]=function(...a){c[field]++;if(field==='draws'&&a[0]===this.TRIANGLES)c.triangles+=(name.includes('Elements')?a[1]:a[2])*(name.endsWith('Instanced')?a[name==='drawElementsInstanced'?4:3]:1)/3;return old.apply(this,a)}
 }
})()"""
sweep="""async ([from,to,duration])=>{
 const j=document.querySelector('#journey'), max=j.scrollHeight-j.clientHeight;
 const canvas=document.querySelector('canvas');
 const counters=()=>({...profile});
 j.scrollTop=from*max;await new Promise(r=>setTimeout(r,1800));
 let start=performance.now(), prev=start, old=counters(), frames=[], sizes=new Set();
 return await new Promise(resolve=>{function tick(now){
 const p=Math.min(1,(now-start)/duration);j.scrollTop=(from+(to-from)*p)*max;
 const next=counters();frames.push({ms:now-prev,draws:next.draws-old.draws,triangles:next.triangles-old.triangles,compile:next.compile-old.compile,link:next.link-old.link,uploads:next.uploads-old.uploads});
 sizes.add(canvas.width+'x'+canvas.height);old=next;prev=now;
 if(p<1)requestAnimationFrame(tick);else resolve({frames,sizes:[...sizes]})
 };requestAnimationFrame(tick)})}"""
def summary(result):
 f=result['frames'][1:]; ms=sorted(x['ms'] for x in f)
 if not ms:return {'frames':0}
 rendered=[x for x in f if x['draws']]
 return {'frames':len(f),'p95_ms':round(ms[min(len(ms)-1,int(len(ms)*.95))],2),'max_ms':round(max(ms),2),'mean_ms':round(statistics.mean(ms),2),'over_50ms':sum(t>50 for t in ms),'avg_draws_per_rendered_interval':round(statistics.mean(x['draws'] for x in rendered),1) if rendered else None,'avg_triangles_per_rendered_interval':round(statistics.mean(x['triangles'] for x in rendered)) if rendered else None,'compile':sum(x['compile'] for x in f),'link':sum(x['link'] for x in f),'buffer_uploads':sum(x['uploads'] for x in f),'sizes':result['sizes']}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chrome,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for filename in args.builds:
  path=pathlib.Path(filename).resolve(); name=path.parent.parent.name
  page=browser.new_page(viewport={'width':240 if args.poses else 390,'height':520 if args.poses else 844},device_scale_factor=1,is_mobile=True,has_touch=True)
  page.add_init_script(init);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  class QuietHandler(SimpleHTTPRequestHandler):
   def log_message(self,*args): pass
  server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=str(path.parent)))
  threading.Thread(target=server.serve_forever,daemon=True).start()
  page.goto(f'http://127.0.0.1:{server.server_port}/{path.name}'+('?doorwayProfile=1' if args.poses else ''),timeout=180000);page.wait_for_selector('#loading',state='hidden',timeout=180000)
  assert page.locator('canvas').is_visible(),errors
  renderer=page.evaluate("""()=>{const g=document.querySelector('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)}""")
  print(name,renderer,flush=True)
  report={'renderer':renderer,'startup':page.evaluate('({...profile})'),'runs':[]}
  if args.poses:
   poses=[]
   for i,u in enumerate([.18,.215,.245,.275,.29,.333,.39,.43,.55,.59,.39,.275,.215]+([0,.08,.47,.72,.82,.92,.99] if args.journey else [])):
    result=page.evaluate("""([u,t,capture])=>{const before={...profile};const start=performance.now();const result=window.doorwayPose(u,t);let delta={};for(const key in before)delta[key]=profile[key]-before[key];const image=capture?document.querySelector('canvas').toDataURL('image/jpeg',.92):null;return {...result,...delta,readback_ms:performance.now()-start,image}}""",[u,2+i/30,not args.no_images and ((i<10 and u in [.18,.215,.245,.29,.333,.55,.59]) or i>=13)])
    data=result.pop('image')
    if data:
     (out/f'{name}-{u:.3f}.jpg').write_bytes(base64.b64decode(data.split(',',1)[1]))
    poses.append({'u':u,**result});print(name,u,result,flush=True)
   report['poses']=poses
   door=[x for x in poses[:13] if x['u']<=.43]
   times=sorted(x['ms'] for x in door)
   report['door_summary']={'n':len(door),'p95_ms':times[min(len(times)-1,int(.95*len(times)))],'max_ms':max(times),'mean_ms':statistics.mean(times),'mean_draw_calls':statistics.mean(x['draws'] for x in door),'mean_triangles':statistics.mean(x['triangles'] for x in door),'compile_events':sum(x['compile'] for x in door),'link_events':sum(x['link'] for x in door)}
   report['errors']=errors;(out/f'{name}.json').write_text(json.dumps(report,indent=2))
   print(name,report['door_summary'],errors,flush=True)
   page.close();server.shutdown();server.server_close();continue
  for a,b in [(0.18,0.43),(0.43,0.18),(0.18,0.43)]:
   result=page.evaluate(sweep,[a,b,4000]);s=summary(result); print(name,a,b,s,flush=True);report['runs'].append({'from':a,'to':b,'summary':s,'raw':result})
  for u in ([] if args.no_images else [.18,.215,.25,.29,.333,.39,.55,.59,.73]):
   page.evaluate("(u)=>{const j=document.querySelector('#journey');j.scrollTop=u*(j.scrollHeight-j.clientHeight)}",u)
   page.wait_for_timeout(2000)
   page.screenshot(path=str(out/f'{name}-{u:.3f}.jpg'),quality=90,timeout=90000)
  report['errors']=errors;(out/f'{name}.json').write_text(json.dumps(report,indent=2))
  print(name,'errors',errors,flush=True);page.close();server.shutdown();server.server_close()
 browser.close()
