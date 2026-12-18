import { teak, eveningProbe } from "./wood";
import { drawingSize } from "./resolution";
import { shower } from "./shower";
import { regalia } from "./royal";
import { carving } from "./ornament";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import pavilionData from "./assets/ceremony-pavilion.glb?url";
import { atmosphere } from "./atmosphere";
import { temple } from "./temple";
import { courtyard } from "./court";
import * as T from "three";
import { gsap } from "gsap";
export type Playback = ((u: number, on: boolean) => void) & {
	materialize: () => void;
};
export async function stage(
	canvas: HTMLCanvasElement,
	report: (n: number) => Promise<void>,
) {
	await report(12);
	const r = new T.WebGLRenderer({ canvas, antialias: true }),
		scene = new T.Scene(),
		cam = new T.PerspectiveCamera(53.13, 1, 0.1, 360);
	const blueprintMaterial = new T.MeshBasicMaterial({
		color: 0xc8e4e8,
		wireframe: true,
		toneMapped: false,
	});
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const clock = { value: 0 };
	r.shadowMap.enabled = true;
	r.shadowMap.autoUpdate = false;
	r.shadowMap.type = T.PCFShadowMap;
	r.toneMapping = T.ACESFilmicToneMapping;
	r.toneMappingExposure = 1.16;
	const architecture = temple(scene);
	const wood = teak();
	const reflectedLight = eveningProbe(r);
	const dais = new T.Group();
	scene.add(dais);
	const pavilionLoader = new GLTFLoader();
	let modelProgress = 12;
	const pavilion = await pavilionLoader.loadAsync(pavilionData, (event) => {
		if (!event.total) return;
		const next = Math.min(33, 12 + Math.floor((event.loaded / event.total) * 21));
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
			if ("envMap" in material) {
				material.envMap = reflectedLight;
				material.envMapIntensity = 0.7;
			}
		}
	});
	dais.add(pavilion.scene);
	await report(34);
	const doors = [-1, 1].map((side) => {
		const pivot = new T.Group();
		pivot.position.set(side * 2.28, -1.34, 27);
		scene.add(pivot);
		const timber = new T.MeshStandardMaterial({
				color: 0xae835f,
				...wood,
				roughness: 0.57,
				bumpScale: 0.032,
			}),
			metal = new T.MeshStandardMaterial({
				color: 0xc28a4c,
				metalness: 0.73,
				envMap: reflectedLight,
				envMapIntensity: 0.9,
				roughness: 0.32,
			});
		const rail = new T.BoxGeometry();
		const hardware: T.Matrix4[] = [];
		function slab(
			x: number,
			y: number,
			z: number,
			w: number,
			h: number,
			d: number,
			mat: T.Material,
		) {
			if (mat === metal) {
				hardware.push(
					new T.Matrix4().makeScale(w, h, d).setPosition(-side * x, y, z),
				);
				return;
			}
			const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
			m.receiveShadow = true;
			m.position.set(-side * x, y, z);
			pivot.add(m);
		}
		slab(1.14, 2.67, 0, 2.28, 5.34, 0.16, timber);
		for (let j = 0; j < 6; j++)
			slab(1.14, j * 1.03 + 0.1, 0.12, 2.28, 0.09, 0.12, metal);
		for (let j = 0; j < 4; j++)
			slab(0.1 + j * 0.69, 2.67, 0.11, 0.08, 5.34, 0.14, metal);
		const rails = new T.InstancedMesh(rail, metal, hardware.length);
		hardware.forEach((matrix, i) => {
			rails.setMatrixAt(i, matrix);
		});
		const studs = new T.InstancedMesh(
			new T.SphereGeometry(0.088, 16, 10),
			metal,
			15,
		);
		for (let j = 0; j < 5; j++)
			for (let i = 0; i < 3; i++)
				studs.setMatrixAt(
					j * 3 + i,
					new T.Matrix4().makeTranslation(
						-side * (0.45 + i * 0.69),
						0.62 + j * 1.03,
						0.16,
					),
				);
		pivot.add(rails, studs);
		carving(pivot, side, reflectedLight);
		return pivot;
	});
	const brass = new T.MeshStandardMaterial({
		color: 0xffab42,
		metalness: 0.57,
		roughness: 0.29,
		side: T.DoubleSide,
	});
	scene.add(new T.HemisphereLight(0xb9d5ff, 0x996052, 1.57));
	const lamp = new T.Group(),
		fire = new T.PointLight(0xff892d, 3, 4);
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
	const flame = new T.Mesh(
		new T.SphereGeometry(1),
		new T.MeshBasicMaterial({ color: 0xfff6ac }),
	);
	fire.position.y = 0.52;
	flame.position.y = 0.4;
	scene.add(fire);
	lamp.add(flame);
	const c = document.createElement("canvas");
	c.width = c.height = 128;
	const ctx = c.getContext("2d") as CanvasRenderingContext2D,
		g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
	g.addColorStop(0, "#fff896");
	g.addColorStop(0.22, "#ff891277");
	g.addColorStop(1, "#ff550000");
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, 128, 128);
	const glow = new T.Sprite(
		new T.SpriteMaterial({
			map: new T.CanvasTexture(c),
			blending: T.AdditiveBlending,
			depthWrite: false,
		}),
	);
	glow.position.y = 0.4;
	glow.scale.setScalar(2);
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
	const innerCourt = courtyard(scene, clock, glow);
	const world = atmosphere(scene, glow, reflectedLight);
	const toss = shower(scene);
	const royal = regalia(scene, glow);
	const lantern = new T.PointLight(0xffba65, 34, 15, 1.6);
	lantern.position.set(0, 3.5, 68);
	scene.add(lantern);
	const fill = new T.DirectionalLight(0xffd3a3, 1.85);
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
	const path = new T.CatmullRomCurve3(
		[
			[0, 1.35, 73.2],
			[0, 0.56, 57.8],
			[0.36, 0.42, 46],
			[0, 0.52, 35.7],
			[0, 0.5, 24],
			[0, 0.19, 19],
			[0.51, 0.6, 12],
			[0, -0.22, 8.3],
			[-0.23, 0.14, 2.3],
			[0, 0.18, -2.7],
			[0, 0.2, -3.2],
			[0, 0.05, 4.75],
			[0, 2.1, 12.3],
		].map((v) => new T.Vector3(...v)),
	);
	const aim = new T.CatmullRomCurve3(
		[
			[0, 9.2, 27],
			[0, 3.5, 26],
			[0, 1.62, 27],
			[0, 1.05, 26],
			[0, 0.2, 12],
			[0, 0, 2],
			[0, 0.32, -5],
			[0, -0.37, -3],
			[0, 0.45, -8],
			[0, 0.32, -9],
			[0, 0.32, -9],
			[0, -0.65, 1.75],
			[0, -0.65, 4],
		].map((v) => new T.Vector3(...v)),
	);
	const travel = { u: 0 };
	let target = 0;
	let ultra = new URLSearchParams(location.search).get("quality") === "4k";
	let adaptiveScale = 1;
	let sampleTime = 0;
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
		quality.title = w + " × " + h;
	}
	function size() {
		resizeBuffer();
		draw();
	}
	async function prepare() {
		resizeBuffer();
		await report(68);
		const target = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType });
		r.setRenderTarget(target);
		r.compile(scene, cam);
		await report(83);
		draw(true);
		r.setRenderTarget(null);
		target.dispose();
		await report(94);
		r.compile(scene, cam);
		draw();
	}
	function draw(warm = false) {
		const t = clock.value,
			u = travel.u;
		// Delay forward motion for the first part of the door gesture, then catch up smoothly.
		const doorProgress = T.MathUtils.clamp((u - 0.25) / 0.083, 0, 1);
		const pathU = u - 0.013 * Math.sin(Math.PI * doorProgress) ** 2;
		path.getPoint(pathU, cam.position);
		const wide = T.MathUtils.smoothstep(cam.aspect, 0.57, 1.32);
		cam.position.z += wide * 0.75 * (1 - T.MathUtils.smoothstep(u, 0, 0.08));
		cam.position.x +=
			wide *
			1.2 *
			T.MathUtils.smoothstep(u, 0.73, 0.78) *
			(1 - T.MathUtils.smoothstep(u, 0.85, 0.91));
		cam.lookAt(aim.getPoint(pathU));
		architecture(u);
		dais.visible = u > 0.245;
		royal(u, t);
		toss(cam.position.z, ceremonyTime, reduced.matches);
		innerCourt(u);
		lantern.intensity =
			(14 + 0.9 * Math.sin(t * 4.31)) *
			(1 - T.MathUtils.smoothstep(u, 0.045, 0.1));
		fill.intensity = 3.2 - 2.85 * T.MathUtils.smoothstep(u, 0.17, 0.34);
		world(t, u, lit);
		r.toneMappingExposure =
			1.17 +
			0.24 * T.MathUtils.smoothstep(u, 0.24, 0.31) -
			0.28 * T.MathUtils.smoothstep(u, 0.45, 0.55);
		doors.forEach((d, i) => {
			d.rotation.y =
				(i ? -1 : 1) * 1.56 * T.MathUtils.smoothstep(u, 0.244, 0.3);
			d.visible = u < 0.36;
		});
		lamp.visible = u > 0.88 && lit;
		lamp.position.set(0.15 * Math.sin(t), -1.64 + 0.04 * Math.sin(t * 2), 1.75);
		flame.scale.set(0.068, 0.19 + 0.025 * Math.sin(t * 12), 0.068);
		fire.position.copy(lamp.position);
		fire.position.y += 0.52;
		fire.intensity = lamp.visible ? 3 + Math.sin(t * 9) * 0.4 : 0;
		petals.visible = u > 0.25;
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
		} else r.render(scene, cam);
	}
	function frame(ms: number) {
		if (
			reduced.matches ||
			document.hidden ||
			ms - last < (travel.u === target ? 31 : 12)
		)
			return;
		const dt = Math.min(0.05, (ms - last) * 0.001);
		// One damped camera update per frame even during high-frequency trackpad input.
		const delta = target - travel.u;
		const frameInterval = ms - last;
		if (frameInterval > 250) {
			sampleTime = 0;
			sampleFrames = 0;
		} else if (!ultra && Math.abs(delta) > 0.000025) {
			sampleTime += frameInterval;
			sampleFrames++;
			if (sampleTime >= 1600) {
				const averageFrame = sampleTime / sampleFrames;
				const nextScale =
					averageFrame > 24
						? Math.max(0.68, adaptiveScale - 0.18)
						: averageFrame < 18
							? Math.min(1, adaptiveScale + 0.18)
							: adaptiveScale;
				if (nextScale !== adaptiveScale) {
					adaptiveScale = nextScale;
					resizeBuffer();
				}
				sampleTime = 0;
				sampleFrames = 0;
			}
		} else {
			sampleTime = 0;
			sampleFrames = 0;
		}
		travel.u =
			Math.abs(delta) < 0.000025
				? target
				: gsap.utils.interpolate(travel.u, target, 1 - Math.exp(-dt * 15));
		ceremonyTime += dt;
		last = ms;
		clock.value = ms * 0.001;
		draw();
	}
	await prepare();
	// First render the actual camera and geometry as a 3D wire sketch.
	scene.overrideMaterial = blueprintMaterial;
	draw();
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
	playback.materialize = () => {
		blueprintMaterial.color.setHex(0xffd08a);
		window.setTimeout(() => {
			scene.overrideMaterial = null;
			draw();
		}, 260);
	};
	return playback;
}
