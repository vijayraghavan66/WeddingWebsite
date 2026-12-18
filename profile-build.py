import pathlib, subprocess, sys
for root, out in [(pathlib.Path('../baseline').resolve(),'baseline-pose'), (pathlib.Path('../checkpoint').resolve(),'checkpoint-pose'), (pathlib.Path('.').resolve(),'fixed-pose')]:
 p=root/'scene.ts'; original=p.read_text()
 hook='''\n\tif (new URLSearchParams(location.search).has("doorwayProfile")) {
		Object.assign(window, { doorwayPose: (u: number, t: number) => {
			r.setAnimationLoop(null);
			travel.u = target = u;
			arrival = 1;
			clock.value = t;
			ceremonyTime = t;
			const start = performance.now();
			draw();
			gl.finish();
			return { ms: performance.now() - start, width: canvas.width, height: canvas.height, calls: r.info.render.calls, triangles: r.info.render.triangles, programs: r.info.programs?.length };
		}});
	}\n'''
 try:
  p.write_text(original.replace('return playback;',hook+'\treturn playback;'))
  subprocess.run(['npm','exec','vite','--','build','--outDir',str(root.parent/out/'dist')],cwd=root,check=True,stdout=subprocess.DEVNULL)
 finally:
  p.write_text(original)
