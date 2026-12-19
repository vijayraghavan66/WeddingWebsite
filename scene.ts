import { cinematic } from "./cinematic";
import { eveningProbe } from "./wood";
import { loadHeritage, antiqueBrass } from "./heritage";
import { drawingSize } from "./resolution";
import { shower } from "./shower";
import { regalia } from "./royal";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import twilightHdr from "./assets/env/twilight_sunset_1k.hdr?url";
import courtyardHdr from "./assets/env/evening_museum_courtyard_1k.hdr?url";
import pavilionData from "./assets/royal-kalyana/mandapam-assembled.meshopt.glb?url";
import { installBlueprint, materialise, blueprintPass } from "./blueprint";
import { installLamps } from "./lamp-rig";
import { weddingFlowers } from "./stage-flowers";
import { atmosphere } from "./atmosphere";
import { temple } from "./temple";
import { courtyard } from "./court";
import { oilFlame } from "./fire";
import { VilakkuLighting, loadRoyalBake, applyRoyalBake } from "./lighting";
import * as T from "three";
import { gsap } from "gsap";
export type Playback = ((u: number, on: boolean) => void) & { arrive: () => void };
export async function stage(
	canvas: HTMLCanvasElement,
	report: (n: number) => Promise<void>,
	onPhotoOpen?: (index: number, rect: DOMRect) => void,
) {
	await report(12);
	const r = new T.WebGLRenderer({ canvas, antialias: true }),
		scene = new T.Scene(),
		cam = new T.PerspectiveCamera(53.13, 1, 0.1, 360);
	const ktx2=new KTX2Loader().detectSupport(r); // Default path: Vite emits one hashed module-relative transcoder (works under GitHub Pages subpaths).
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const clock = { value: 0 };
	r.shadowMap.enabled = true;
	r.shadowMap.autoUpdate = false;
	r.shadowMap.type = T.PCFShadowMap;
	r.toneMapping = T.ACESFilmicToneMapping;
	r.toneMappingExposure = cinematic.exposure;
	r.outputColorSpace = T.SRGBColorSpace;
	const [kit,bake,hdr] = await Promise.all([loadHeritage(ktx2),loadRoyalBake(),
		new HDRLoader().loadAsync(courtyardHdr).catch(()=>null)]);
	const twilight=await new HDRLoader().loadAsync(twilightHdr).catch(()=>null);
	const lighting=new VilakkuLighting(scene,4);
	// Poly Haven evening_museum_courtyard (CC0) prefiltered once; procedural probe only if the HDR fails.
	let reflectedLight:T.Texture;
	if(hdr){hdr.mapping=T.EquirectangularReflectionMapping;const pm=new T.PMREMGenerator(r);reflectedLight=pm.fromEquirectangular(hdr).texture;pm.dispose();hdr.dispose();}
	else reflectedLight = eveningProbe(r);
	scene.environment = reflectedLight;
	scene.environmentIntensity = cinematic.hdr;
	// Antique gold/brass: physically based metal; reflections come from scene.environment only.
	kit.Lamp.material.color.setHex(0xd9b46a);
	kit.Lamp.material.metalness=1;
	kit.Lamp.material.roughness=.32;
	kit.DoorBrass.material.color.setHex(0xc9a05a);
	kit.DoorBrass.material.metalness=1;
	kit.DoorBrass.material.roughness=.4;
	for (const m of [kit.Lamp.material, kit.DoorBrass.material]) antiqueBrass(m);
	const architecture = temple(scene, clock, kit, bake);
	// Actual loaded geometry as a blueprint, captured once before material preparation.
	cam.aspect = 0.68; cam.fov=63; cam.updateProjectionMatrix();
	cam.position.set(0,1.35,73.2);cam.lookAt(0,9.2,27);
	// Real-time blueprint: the actual loaded architecture drawn as gold world-space lines,
	// materialising upward in step with genuine preparation progress.
	installBlueprint(scene);materialise.value=0;
	const sky=scene.children.find(o=>o.name==="HeritageSky");
	r.setClearColor(0x080b10);
	if(sky&&twilight){const u=((sky as T.Mesh).material as T.ShaderMaterial).uniforms;twilight.colorSpace=T.LinearSRGBColorSpace;u.photo.value=twilight;u.photoMix.value=.82;}const blueprintFrame=()=>blueprintPass(scene,()=>r.render(scene,cam));
	r.setSize(Math.round(innerWidth*Math.min(devicePixelRatio,1.5)),Math.round(innerHeight*Math.min(devicePixelRatio,1.5)),false);
	cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
	blueprintFrame();document.body.classList.add("blueprint-live");
	let paint:()=>void=blueprintFrame;
	report=(base=>async(n:number)=>{materialise.value=Math.max(materialise.value,n<70?0:Math.min(.45,(n-70)/30*.45));paint();await base(n);})(report);
	await report(25);
	const dais = new T.Group();
	scene.add(dais);
	const pavilionLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
	let modelProgress = 25;
	const pavilion = await pavilionLoader.loadAsync(pavilionData, (event) => {
		if (!event.total) return;
		const next = Math.min(48, 25 + Math.floor((event.loaded / event.total) * 23));
		if (next > modelProgress) {
			modelProgress = next;
			void report(next);
		}
	});
	pavilion.scene.position.set(0, -1.35, -10.18);
	pavilion.scene.traverse((object) => {
		if (!(object instanceof T.Mesh)) return;
		object.castShadow = true;
		object.receiveShadow = true;
		for (const material of Array.isArray(object.material)
			? object.material
			: [object.material]) {
			if (material instanceof T.MeshStandardMaterial && /silk|brocade|velvet/i.test(material.name)) {
				// Woven textiles are dielectric: deep crimson, soft sheen, no metallic glare.
				material.metalness = 0; material.roughness = /velvet/i.test(material.name) ? .78 : .55;
				material.color.multiplyScalar(.82);
				material.envMapIntensity = .35;
			}
			if (material instanceof T.MeshStandardMaterial && material.metalness > .3) {
				// Gilt keeps relief detail instead of clipping to white under the stage wash.
				material.roughness = Math.max(material.roughness, .42); material.envMapIntensity = .7;
			}
			if ("envMap" in material) {
				if (material instanceof T.MeshStandardMaterial && !material.lightMap) applyRoyalBake(material,bake,"bounce");
			}
		}
	});
 installLamps(pavilion.scene,kit,clock,[-1,1].flatMap(side=>[
 {position:new T.Vector3(side*3.45,.44,2.15),scale:1.12},
 {position:new T.Vector3(side*4.06,.44,1.0),scale:.85}
 ]),lighting,.30,1,new T.Vector3(0,-1.35,-10.18));
	// Authored stone roof rests on scanned, sculpted granite piers.
 for(const x of [-3.24,3.24])for(const z of [-1.62,1.62]){
  const column=kit.Pillar.clone();column.position.set(x,.68,z);column.scale.set(1.40,.89,1.30);column.rotation.y=z<0?Math.PI:0;column.castShadow=column.receiveShadow=true;pavilion.scene.add(column);
 }
 dais.add(pavilion.scene);
	weddingFlowers(pavilion.scene,kit,clock,lighting);
	const stageWash = new T.SpotLight(0xffd2a4, 150, 28, .80, .72, 2);
	stageWash.position.set(0,6.0,-5.8); stageWash.target.position.set(0,1.65,-10.0);
	scene.add(stageWash,stageWash.target);
	const stageBounce = new T.DirectionalLight(0xffd5a8,.42);
	stageBounce.position.set(-1,7,-4);stageBounce.target.position.set(0,1.4,-10);
	scene.add(stageBounce,stageBounce.target);
	// Broad, no-shadow practical bounce lifts the sculpted throne from the canopy shade.
	for(const side of [-1,1]){
		const bounce=new T.PointLight(0xffc286,12,10,2);
		bounce.position.set(side*2.7,2.8,-8.6);scene.add(bounce);
	}
	await report(50);
	const doors = [-1, 1].map((side) => {
		const pivot = new T.Group();
		pivot.position.set(side * 2.28, -1.34, 27);
		scene.add(pivot);
		for (const part of [kit.DoorWood, kit.DoorBrass]) {
			const door = part.clone();
			applyRoyalBake(door.material,bake,"bounce");
			door.position.x = -side * 1.14;
			door.scale.x = -side;
			door.receiveShadow = true;
			const m = door.material as T.MeshStandardMaterial;
			if (part === kit.DoorWood && !m.userData.carved) { m.userData.carved = true; m.normalScale.multiplyScalar(1.5); m.roughness = Math.min(m.roughness, .62); }
			pivot.add(door);
		}
		return pivot;
	});
	// Warm grazing wash from the doorway lamps: reveals carving relief and brass.
	const doorWash = new T.PointLight(0xffb066, 9, 7, 2);
	doorWash.position.set(0, 1.4, 29.2);
	scene.add(doorWash);
	const brass = new T.MeshStandardMaterial({
		color: 0xbd9559,
		metalness: .83,
		roughness: .38,
		side: T.DoubleSide,
	});
	scene.add(new T.HemisphereLight(0xb7a6c4, 0x8a6a48, 1.15 * cinematic.fill));
	const lamp = new T.Group(),
		fire = new T.PointLight(0xffb16a, 1.7, 3.6, 2);
	lamp.add(
		new T.Mesh(
			new T.LatheGeometry(
				[
					[0, 0],
					[0.18, 0],
					[0.22, 0.035],
					[0.16, 0.06],
					[0.29, 0.1],
					[0.4, 0.21],
					[0.42, 0.23],
					[0.4, 0.25],
					[0.37, 0.22],
					[0, 0.14],
				].map(([x, y]) => new T.Vector2(x, y)),
				48,
			),
			brass,
		),
	);
	const wick = new T.Mesh(
		new T.CylinderGeometry(0.012, 0.018, 0.075, 7),
		new T.MeshStandardMaterial({ color: 0x21150e, roughness: 0.96 }),
	);
	wick.position.y = 0.27;
	const flame = oilFlame(clock);
	fire.position.y = 0.48;
	flame.position.y = 0.30;
	scene.add(fire);
	lamp.add(wick, flame);
	const c = document.createElement("canvas");
	c.width = c.height = 128;
	const ctx = c.getContext("2d") as CanvasRenderingContext2D,
		g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
	g.addColorStop(0, "#ffbb5d66");
	g.addColorStop(0.22, "#ff771f55");
	g.addColorStop(1, "#ff550000");
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, 128, 128);
	const glow = new T.Sprite(
		new T.SpriteMaterial({
			map: new T.CanvasTexture(c),
			blending: T.AdditiveBlending,
			opacity: 0.10,
			depthWrite: false,
		}),
	);
	glow.position.y = 0.34;
	glow.scale.set(0.36, 0.36, 1);
	lamp.add(glow);
	scene.add(lamp);
	const petals = new T.InstancedMesh(
			new T.SphereGeometry(1, 7, 5),
			new T.MeshStandardMaterial({ color: 0xff9996 }),
			80,
		),
		obj = new T.Object3D();
	scene.add(petals);
	petals.frustumCulled = false;
	await report(55);
	const innerCourt = await courtyard(scene, clock, glow, kit,lighting,bake);
	const photoRaycaster = new T.Raycaster();
	const pointer = new T.Vector2();
	const photoRect = (object: T.Object3D) => {
		const bounds = new T.Box3().setFromObject(object);
		const corners: T.Vector3[] = [];
		for (const x of [bounds.min.x, bounds.max.x])
			for (const y of [bounds.min.y, bounds.max.y])
				for (const z of [bounds.min.z, bounds.max.z])
					corners.push(new T.Vector3(x, y, z));
		for (const corner of corners) corner.project(cam);
		const left = Math.min(...corners.map((p) => (p.x * 0.5 + 0.5) * innerWidth));
		const right = Math.max(...corners.map((p) => (p.x * 0.5 + 0.5) * innerWidth));
		const top = Math.min(...corners.map((p) => (-p.y * 0.5 + 0.5) * innerHeight));
		const bottom = Math.max(...corners.map((p) => (-p.y * 0.5 + 0.5) * innerHeight));
		return new DOMRect(left, top, right - left, bottom - top);
	};
	const cardAt = (event: PointerEvent) => {
		if (
			travel.u < 0.3 ||
			travel.u >= 0.56 ||
			document.querySelector("dialog[open]")
		)
			return undefined;
		const rect = canvas.getBoundingClientRect();
		pointer.set(
			((event.clientX - rect.left) / rect.width) * 2 - 1,
			-((event.clientY - rect.top) / rect.height) * 2 + 1,
		);
		photoRaycaster.setFromCamera(pointer, cam);
		const hits = photoRaycaster.intersectObjects(innerCourt.photoTargets, true);
		let node = hits[0]?.object as T.Object3D | undefined;
		while (node && node.userData.photoIndex === undefined) node = node.parent ?? undefined;
		return node;
	};
	addEventListener("pointermove", (event) => {
		if ((event.target as HTMLElement).closest?.("button, a, dialog")) return;
		document.documentElement.style.cursor = cardAt(event) ? "pointer" : "";
	});
	addEventListener("click", (event) => {
		if ((event.target as HTMLElement).closest?.("button, a, dialog")) return;
		const photo = cardAt(event);
		if (!photo || !onPhotoOpen) return;
		const card = photo.userData.card as T.Object3D | undefined;
		onPhotoOpen(photo.userData.photoIndex as number, photoRect(card ?? photo));
	});
	await report(62);
	const world = atmosphere(scene, glow, reflectedLight, clock);
	const toss = shower(scene);
	const royal = regalia(scene, glow, clock, kit,lighting,bake);
	const lantern = new T.PointLight(0xffc18a, 9, 15, 2);
	lantern.position.set(0, 3.5, 68);
	scene.add(lantern);
	// Architectural wash placed above the red carpet, grazing the stone
	// facade so relief and cornice depth remain visible at blue hour.
	const facadeWash = new T.SpotLight(0xffe4c2, 700, 60, .55, .85, 2);
	facadeWash.position.set(-9, 19, 48);
	facadeWash.target.position.set(0, 14, 27);
	scene.add(facadeWash, facadeWash.target);
	const fill = new T.DirectionalLight(0xffe8c9, 1.85);
	fill.position.set(-29, 25, 48);
	fill.target.position.set(0, 5, 33);
	scene.add(fill.target);
	fill.castShadow = true;
	Object.assign(fill.shadow.camera, {
		left: -20,
		right: 20,
		top: 22,
		bottom: -22,
		near: 1,
		far: 74,
	});
	fill.shadow.camera.updateProjectionMatrix();
	fill.shadow.mapSize.set(1536, 1536);
	fill.shadow.normalBias = 0.025;
	fill.shadow.bias = -0.00018;
	fill.shadow.autoUpdate = false;
	fill.shadow.needsUpdate = true;
	scene.add(fill);
	let ceremonyTime = 0;
	let lit = false,
		last = 0;
	let arrival = 0,
		arrivalStart = 0,
		arriving = false;
	const path = new T.CatmullRomCurve3(
		[
			[-1.15, 0.85, 67.2],
			[-.72, 0.52, 57.8],
			[-.40, 0.42, 46],
			[0, 0.52, 35.7],
			[0, 0.5, 24],
			[-.68, 0.30, 19],
			[-.85, 0.52, 12],
			[0, -0.22, 8.3],
			[-0.23, 0.14, 2.3],
			[-.58, 0.55, -1.1],
			[-.24, 0.55, -1.7],
			[0, 0.05, 4.75],
			[0, 2.1, 12.3],
		].map((v) => new T.Vector3(...v)),
	);
	const aim = new T.CatmullRomCurve3(
		[
			[0, 10.1, 27],
			[0, 5.0, 26],
			[0, 1.62, 27],
			[0, 1.05, 26],
			[0, .75, 12],
			[.10, .75, 2],
			[.20, .75, -5],
			[0, -0.37, -3],
			[0, 0.45, -8],
			[0, 1.25, -10],
			[0, 1.25, -10],
			[0, -0.65, 1.75],
			[0, -0.65, 4],
		].map((v) => new T.Vector3(...v)),
	);
	// Chapter shot keys: [u, camDy, aimDy, fovMul, portraitCamDy, portraitAimDy, portraitFovMul].
	const shots: number[][] = [
		[0.0, -0.35, 1.2, 0.9, -0.05, -0.6, -0.12], // entrance: low monumental, full gopuram
		[0.12, -0.2, 0.4, 0.92, 0.0, -0.9, 0.04],
		[0.25, -0.1, -0.1, 0.88, 0.0, -0.5, 0.16], // doors: portrait widens to frame the opening
		[0.34, -0.45, -0.35, 0.95, 0.0, -0.5, 0.02], // lotus: near water level
		[0.5, -0.55, -0.75, 0.96, 0.0, -0.3, 0.0], // hall: low, aimed down into court
		[0.78, -0.1, 0.1, 0.78, 0.0, -0.2, -0.16], // mandapam: throne fills frame
		[0.92, 0.0, 0.0, 0.85, 0.0, -0.1, -0.1], // blessings: intimate
		[1.0, 0.0, 0.0, 0.88, 0.0, 0.1, -0.06],
	];
	const shotOut = [0, 0, 1, 0, 0, 1];
	const shotAt = (u: number) => {
		let i = 0;
		while (i < shots.length - 2 && u > shots[i + 1][0]) i++;
		const a = shots[i], b = shots[i + 1];
		const s = T.MathUtils.smootherstep(u, a[0], b[0]);
		for (let j = 0; j < 6; j++) shotOut[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * s;
		return shotOut;
	};
	const doorEase = (u: number) => T.MathUtils.smoothstep(u, 0.14, 0.19) * (1 - T.MathUtils.smoothstep(u, 0.28, 0.32));
	const travel = { u: 0 };
	let target = 0;
	let ultra = new URLSearchParams(location.search).get("quality") === "4k";
	// Start high-DPR phones near a practical 60 fps pixel budget instead of spending
	// the first several seconds dropping frames while the adaptive scaler catches up.
	const adaptiveScaleCap = devicePixelRatio >= 2.5 ? 0.58 : devicePixelRatio >= 1.5 ? 0.62 : 1;
	let adaptiveScale = adaptiveScaleCap;
	let sampleTime = 0;
	let pendingScale: number | undefined;
	let pendingResize = false;
	let preparing = true;
	const critical = (u: number) => u >= 0.18 && u <= 0.43;
	const aimPoint = new T.Vector3();
	let sampleFrames = 0;
	const quality = document.getElementById("quality") as HTMLButtonElement;
	const gl = r.getContext();
	const limit = Math.min(
		r.capabilities.maxTextureSize,
		gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
		...gl.getParameter(gl.MAX_VIEWPORT_DIMS),
	);
	quality.onclick = () => {
		ultra = !ultra;
		adaptiveScale = 1;
		pendingScale = undefined;
		sampleTime = 0;
		sampleFrames = 0;
		if (location.protocol !== "file:") {
			const link = new URL(location.href);
			if (ultra) link.searchParams.set("quality", "4k");
			else link.searchParams.delete("quality");
			history.replaceState(null, "", link);
		}
		size();
	};
	function resizeBuffer() {
		const width = canvas.clientWidth || innerWidth,
			height = canvas.clientHeight || innerHeight;
		cam.aspect = width / height;
		cam.fov = T.MathUtils.clamp(
			(2 * Math.atan(0.335 / cam.aspect) * 180) / Math.PI,
			57,
			78,
		);
		cam.userData.baseFov = cam.fov;
		cam.updateProjectionMatrix();
		const [w, h] = drawingSize(
			width,
			height,
			devicePixelRatio,
			ultra,
			limit,
			adaptiveScale,
		);
		if (canvas.width !== w || canvas.height !== h) r.setSize(w, h, false);
		quality.setAttribute("aria-pressed", String(ultra));
		quality.title = `${w} × ${h}`;
	}
	function size() {
		if (!preparing && !reduced.matches && (critical(travel.u) || critical(target))) {
			pendingResize = true;
			return;
		}
		pendingResize = false;
		resizeBuffer();
		draw();
	}
	async function prepare() {
		resizeBuffer();
		await report(68);
		installBlueprint(scene); // late-added pavilion/court/flowers get the same single variant
		const initialPose=travel.u;
		// During prewarm the visible canvas keeps showing the opening pose materialising.
		paint=()=>{const u=travel.u,t=target;travel.u=target=initialPose;r.setViewport(0,0,canvas.width,canvas.height);blueprintPass(scene,()=>draw());travel.u=u;target=t;r.setViewport(0,0,16,16);};
		draw();
		// Match the actual screen output color space and tone mapping. A small
		// viewport avoids expensive full-size rasterization without reallocating
		// the drawing buffer. Reflector renders its own offscreen variants.
		r.setViewport(0, 0, 16, 16);
		try {
			draw(false, true);
			await r.compileAsync(scene, cam);
			draw(true);
			await report(75);
			const initialU = travel.u;
			const initialTarget = target;
			const checkpoints=[0.18, 0.22, 0.245, 0.26, 0.275, 0.29, 0.32, 0.327, 0.335, 0.34, 0.35, 0.40, 0.409, 0.426, 0.44, 0.449, 0.55, 0.78, 0.92, 0.925, 0.966];
			for (const [i,checkpoint] of checkpoints.entries()) {
				travel.u = target = checkpoint;
				draw(false, true);
				await r.compileAsync(scene, cam);
				draw();
				await report(76+Math.floor((i+1)/checkpoints.length*17));
			}
			// Reflector passes render into a linear, un-tonemapped target, which yields distinct
			// program variants. Compile every object (including currently hidden chapters) for it.
			const hidden: T.Object3D[] = [];
			scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
			const reflectionTargets: T.WebGLRenderTarget[] = [];
			scene.traverse((o) => { const t = (o as unknown as { getRenderTarget?: () => T.WebGLRenderTarget }).getRenderTarget?.(); if (t) reflectionTargets.push(t); });
			for (const target of reflectionTargets) { r.setRenderTarget(target); await r.compileAsync(scene, cam); }
			r.setRenderTarget(null);
			await r.compileAsync(scene, cam);
			for (const o of hidden) o.visible = false;
			// Leave the planar projection on the first clear view of the tank.
			travel.u=target=.335;draw();
			travel.u = initialU;
			target = initialTarget;
		} finally {
			r.setViewport(0, 0, canvas.width, canvas.height);
			toss.reset();
			preparing = false;
			paint=()=>draw();
		}
		draw();
		document.body.classList.add("scene-ready");
		await report(95);
	}
	// Profiling only (?profile): GPU frame time via EXT_disjoint_timer_query_webgl2, reported to window.qa.
	if (new URLSearchParams(location.search).has("profile")) (window as unknown as {__r:unknown,__s:unknown}).__r = r, (window as unknown as {__s:unknown}).__s = scene;
	const gpuTimer = new URLSearchParams(location.search).has("profile") ? (() => {
		const gl = r.getContext() as WebGL2RenderingContext;
		const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
		const qa = ((window as unknown as { qa?: Record<string, unknown> }).qa ??= {});
		if (!ext) { qa.gpuTimer = "unavailable: EXT_disjoint_timer_query_webgl2 not exposed"; return undefined; }
		qa.gpuTimer = "EXT_disjoint_timer_query_webgl2";
		const pending: WebGLQuery[] = [];
		return (render: () => void) => {
			while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
				const q = pending.shift()!;
				if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) qa.lastGpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
				gl.deleteQuery(q);
			}
			if (pending.length > 4) { render(); return; }
			const q = gl.createQuery()!;
			gl.beginQuery(ext.TIME_ELAPSED_EXT, q); render(); gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(q);
		};
	})() : undefined;
	function draw(warm = false, updateOnly = false) {
		const t = clock.value,
			u = travel.u;
		// Keep the camera moving continuously; the doors open before the path reaches them.
		path.getPoint(u, cam.position);
		const wide = T.MathUtils.smoothstep(cam.aspect, 0.57, 1.32);
		cam.position.z += wide * 0.75 * (1 - T.MathUtils.smoothstep(u, 0, 0.08));
		cam.position.x +=
			wide *
			1.2 *
			T.MathUtils.smoothstep(u, 0.73, 0.78) *
			(1 - T.MathUtils.smoothstep(u, 0.85, 0.91));
		// Portrait: step back from the doorway so the leaves frame the opening.
		cam.position.z += (1 - wide) * 1.6 * T.MathUtils.smoothstep(u, 0.1, 0.2) * (1 - T.MathUtils.smoothstep(u, 0.3, 0.38));
		aim.getPoint(u, aimPoint);
		// Chapter choreography: smooth keyed offsets (height, aim height, lens) with portrait variants.
		const portrait = 1 - wide;
		const k = shotAt(u);
		cam.position.y += k[0] + portrait * k[3];
		aimPoint.y += k[1] + portrait * k[4];
		const baseFov = cam.userData.baseFov ?? cam.fov;
		cam.userData.baseFov = baseFov;
		const fov = baseFov * (k[2] + portrait * k[5]);
		if (Math.abs(cam.fov - fov) > 1e-3) { cam.fov = fov; cam.updateProjectionMatrix(); }
		cam.lookAt(aimPoint);
		architecture(u);
		// Prewarm the distant pavilion, but do not submit its high-detail geometry
		// while the foreground doorway masks it.
		dais.visible = u > 0.245;
		royal(u, t);
		lighting.update(cam.position,u,t);
		toss(cam.position.z, ceremonyTime, reduced.matches || preparing);
		innerCourt(u, cam.position.z);
		lantern.intensity =
			(7.5 + 0.5 * Math.sin(t * 4.31)) *
			(1 - T.MathUtils.smoothstep(u, 0.045, 0.1)) *
			(0.22 + 0.78 * arrival);
		fill.intensity = cinematic.key *
			(1.85 - 0.24 * T.MathUtils.smoothstep(u, 0.17, 0.34)) *
			(0.84 + 0.16 * arrival);
		world(t, u, lit);
		const baseExposure =
			cinematic.exposure +
			0.07 * T.MathUtils.smoothstep(u, 0.24, 0.31) -
			0.025 * T.MathUtils.smoothstep(u, 0.45, 0.55);
		r.toneMappingExposure = baseExposure * (0.93 + 0.07 * arrival);
		doors.forEach((d, i) => {
			d.rotation.y =
				(i ? -1 : 1) * 1.56 * T.MathUtils.smoothstep(u, 0.17, 0.27);
			d.visible = u < 0.4;
		});
		lamp.visible = u > 0.88 && lit;
		lamp.position.set(0.15 * Math.sin(t), -1.64 + 0.04 * Math.sin(t * 2), 1.75);
		fire.position.copy(lamp.position);
		fire.position.y += 0.48;
		fire.intensity = lamp.visible
			? 2.7 + 0.42 * Math.sin(t * 8.3) + 0.2 * Math.sin(t * 13.7 + 0.8)
			: 0;
		petals.visible = u > 0.36;
		if (petals.visible) {
			for (let i = 0; i < 80; i++) {
				obj.position.set(
					7 * Math.sin(i * 34) + 0.45 * Math.sin(t + i),
					6 - ((i * 7.73 + t * 0.48) % 12),
					Math.cos(i * 78) * 4,
				);
				obj.rotation.set(i + t, i * 3 + t * 0.7, i);
				obj.scale.set(0.045, 0.09, 0.012);
				obj.updateMatrix();
				petals.setMatrixAt(i, obj.matrix);
			}
			petals.instanceMatrix.needsUpdate = true;
		}
		if (updateOnly) return;
		if (warm) {
			// Populate both static shadow maps with the complete architecture before culling.
			const hidden: T.Object3D[] = [];
			scene.traverse((o) => {
				if (!o.visible) {
					hidden.push(o);
					o.visible = true;
				}
			});
			r.shadowMap.needsUpdate = true;
			// The Reflector disables shadow auto-update, so temporarily hide its plane only.
			const reflectors: T.Object3D[] = [];
			scene.traverse((o) => {
				if (o.type === "Reflector") {
					reflectors.push(o);
					o.visible = false;
				}
			});
			r.render(scene, cam);
			for (const o of reflectors) o.visible = true;
			for (const o of hidden) o.visible = false;
		} else if (gpuTimer) gpuTimer(() => r.render(scene, cam));
		else r.render(scene, cam);
	}
	function frame(ms: number) {
		if (document.querySelector("dialog[open]")) {
			last = ms;
			return;
		}
		if (
			reduced.matches ||
			document.hidden ||
			ms - last < (travel.u === target && !arriving ? 31 : 12)
		)
			return;
		const dt = Math.min(0.05, (ms - last) * 0.001);
		// One damped camera update per frame even during high-frequency trackpad input.
		const delta = target - travel.u;
		const frameInterval = ms - last;
		if (arriving) {
			arrival = T.MathUtils.clamp((ms - arrivalStart) / 1900, 0, 1);
			if (arrival === 1) arriving = false;
		}
		if (frameInterval > 250) {
			sampleTime = 0;
			sampleFrames = 0;
		} else if (!ultra && Math.abs(delta) > 0.000025) {
			sampleTime += frameInterval;
			sampleFrames++;
			if (sampleTime >= 1600) {
				const averageFrame = sampleTime / sampleFrames;
				const nextScale =
					averageFrame > 20
						? Math.max(0.52, adaptiveScale - 0.12)
						: averageFrame < 14
							? Math.min(adaptiveScaleCap, adaptiveScale + 0.08)
							: adaptiveScale;
				if (nextScale !== adaptiveScale) {
					pendingScale = nextScale;
				}
				sampleTime = 0;
				sampleFrames = 0;
			}
		} else {
			sampleTime = 0;
			sampleFrames = 0;
		}
		const safePath = !critical(travel.u) && !critical(target);
		const canRescale = safePath && pendingScale !== undefined;
		const canResize = safePath && Math.abs(delta) < 0.000025 && pendingResize;
		if (canRescale || canResize) {
			if (pendingScale !== undefined) adaptiveScale = pendingScale;
			pendingScale = undefined;
			pendingResize = false;
			resizeBuffer();
		}
		travel.u =
			Math.abs(delta) < 0.000025
				? target
				: gsap.utils.interpolate(travel.u, target, 1 - Math.exp(-dt * (15 - 5 * doorEase(travel.u))));
		ceremonyTime += dt;
		last = ms;
		clock.value = ms * 0.001;
		draw();
	}
	await prepare();
	// Publish the ready state only after models, photo textures and the renderer are prepared.
	draw();
	document.body.classList.add("scene-ready");
	let resizeTimer: number | undefined;
	addEventListener("resize", () => {
		window.clearTimeout(resizeTimer);
		resizeTimer = window.setTimeout(size, 120);
	});
	r.setAnimationLoop(frame);
	const playback = ((u: number, on: boolean) => {
		lit = on;
		target = u;
		if (reduced.matches) {
			travel.u = u;
			draw();
			return;
		}
	}) as Playback;
	playback.arrive = () => {
		// Final materialisation of the real temple: the same compiled programs, only a uniform moves.
		if (reduced.matches) materialise.value = 1;
		else gsap.to(materialise, { value: 1, duration: 1.1, ease: "power2.inOut", onUpdate: draw });
		if (reduced.matches) {
			arrival = 1;
			draw();
			return;
		}
		arrival = 0;
		arrivalStart = performance.now();
		arriving = true;
		draw();
	};
	return playback;
}
