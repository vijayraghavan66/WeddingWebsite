import * as T from "three";
/** Shared uniform: 0 = golden world-space blueprint of the real scene geometry, 1 = full material. */
export const materialise = { value: 1 };
const done = new WeakSet<T.Material>();
const VERT = `
vec4 bpWorld=vec4(transformed,1.);
#ifdef USE_INSTANCING
bpWorld=instanceMatrix*bpWorld;
#endif
vBpWorld=(modelMatrix*bpWorld).xyz;`;
const FRAG = `
if(uBp<.999){
 // Sweep rises from the floor to the gopuram finial; above it only gold construction lines remain.
 float bpFront=mix(-3.,46.,uBp);
 float bpD=vBpWorld.y-bpFront;
 vec3 bpGold=vec3(1.,.74,.36);
 if(bpD>0.){
  vec3 q=vBpWorld*.7;vec3 f=abs(fract(q)-.5);vec3 w=fwidth(q)*1.2;
  vec3 l=(1.-smoothstep(vec3(0.),w,.5-f))*(1.-smoothstep(.12,.45,w));
  vec3 bpN=normalize(cross(dFdx(vBpWorld),dFdy(vBpWorld)));
  float bpFloor=smoothstep(.7,.95,abs(bpN.y));
  float line=max(max(l.x,l.y),l.z)*exp(-bpD*.035)*mix(.8,0.,bpFloor);
  if(line<.08)discard;
  gl_FragColor=vec4(bpGold*line*.85,1.);
 } else gl_FragColor.rgb+=bpGold*exp(bpD*2.6)*1.4;
}
#include <dithering_fragment>`;
/** Render one blueprint frame: custom-shader surfaces (sky, water) are withheld until materialisation. */
export function blueprintPass(scene: T.Object3D, render: () => void) {
	// Hide at material level: the journey's draw() re-applies object visibility per chapter.
	const off = new Set<T.Material>();
	scene.traverse((o) => {
		const mm = (o as T.Mesh).material as T.Material | T.Material[] | undefined;
		if (!mm) return;
		for (const m of Array.isArray(mm) ? mm : [mm]) if (m.visible && !done.has(m)) off.add(m);
	});
	for (const m of off) m.visible = false;
	render();
	for (const m of off) m.visible = true;
}
/** Install on every lit/basic mesh material before shader prewarming: one stable variant, no recompiles. */
export function installBlueprint(scene: T.Object3D) {
	scene.traverse((o) => {
		const mesh = o as T.Mesh;
		if (!mesh.isMesh) return;
		for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
			const s = m as T.MeshStandardMaterial;
			if (!m || done.has(m) || (m as T.ShaderMaterial).isShaderMaterial || !("isMeshStandardMaterial" in s || "isMeshBasicMaterial" in s || "isMeshLambertMaterial" in s || "isMeshPhongMaterial" in s)) continue;
			done.add(m);
			const previous = m.onBeforeCompile.bind(m);
			const key = m.customProgramCacheKey();
			m.onBeforeCompile = (shader, r) => {
				previous(shader, r);
				shader.uniforms.uBp = materialise;
				shader.vertexShader = shader.vertexShader
					.replace("#include <common>", "#include <common>\nvarying vec3 vBpWorld;")
					.replace("#include <project_vertex>", "#include <project_vertex>" + VERT);
				shader.fragmentShader = shader.fragmentShader
					.replace("#include <common>", "#include <common>\nuniform float uBp;varying vec3 vBpWorld;")
					.replace("#include <dithering_fragment>", FRAG);
			};
			m.customProgramCacheKey = () => key + "-bp";
			m.needsUpdate = true;
		}
	});
}
