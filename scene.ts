import { temple } from "./temple";
import { courtyard } from "./court";
import * as T from "three";
import { gsap } from "gsap";
import court from "./court.webp";
import door from "./door.webp";
document.body.style.setProperty("--court", "url(" + court + ")");
document.body.style.setProperty("--door", "url(" + door + ")");
export function stage(canvas: HTMLCanvasElement) {
	const r = new T.WebGLRenderer({ canvas, antialias: false }),
		scene = new T.Scene(),
		cam = new T.PerspectiveCamera(53.13, 1, 0.1, 360);
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const clock = { value: 0 };
	r.shadowMap.enabled = true;
	r.shadowMap.type = T.PCFShadowMap;
	r.toneMapping = T.ACESFilmicToneMapping;
	r.toneMappingExposure = 1.16;
	temple(scene);
	const doors = [-1, 1].map((side) => {
		const pivot = new T.Group();
		pivot.position.set(side * 2.28, -1.34, 27);
		scene.add(pivot);
		const timber = new T.MeshStandardMaterial({ color: 0x592810 }),
			metal = new T.MeshStandardMaterial({ color: 0xe69733, metalness: 0.48 });
		function slab(
			x: number,
			y: number,
			z: number,
			w: number,
			h: number,
			d: number,
			mat: T.Material,
		) {
			const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
			m.position.set(-side * x, y, z);
			pivot.add(m);
		}
		slab(1.14, 2.67, 0, 2.28, 5.34, 0.16, timber);
		for (let j = 0; j < 6; j++)
			slab(1.14, j * 1.03 + 0.1, 0.12, 2.28, 0.09, 0.12, metal);
		for (let j = 0; j < 4; j++)
			slab(0.1 + j * 0.69, 2.67, 0.11, 0.08, 5.34, 0.14, metal);
		for (let j = 0; j < 5; j++)
			for (let i = 0; i < 3; i++) {
				const stud = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), metal);
				stud.position.set(-side * (0.45 + i * 0.69), 0.62 + j * 1.03, 0.16);
				pivot.add(stud);
			}
		return pivot;
	});
	const brass = new T.MeshStandardMaterial({
		color: 0xffab42,
		metalness: 0.57,
		roughness: 0.29,
		side: T.DoubleSide,
	});
	scene.add(new T.HemisphereLight(0xffefd8, 0x683f46, 1.25));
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
	lamp.add(fire, flame);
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
	const hall = courtyard(scene, clock, glow);
	const look = { x: 0, y: 0 };
	addEventListener("pointermove", (ev) => {
		if (page && !reduced.matches) {
			look.x = (ev.clientX / innerWidth - 0.5) * 0.52;
			look.y = (ev.clientY / innerHeight - 0.5) * 0.18;
		}
	});
	let moving = false,
		slow = false;
	let page = 0,
		lit = false,
		last = 0;
	const path = new T.CatmullRomCurve3(
		[
			[36, 30, 62],
			[12, 17, 59],
			[0, 5, 42],
			[0, 1.1, 31],
			[0, 1, 23],
			[1.5, 2.3, 14],
			[0, 0.35, 7],
			[0, 0.1, 2],
			[0, 0.15, -3],
		].map((v) => new T.Vector3(...v)),
	);
	const aim = new T.CatmullRomCurve3(
		[
			[0, 4, 5],
			[0, 8, 24],
			[0, 5, 26],
			[0, 1, 24],
			[0, 1, 0],
			[0, 1, -6],
			[0, 0.2, -6],
			[0, 0.4, -8],
			[0, 0.8, -9],
		].map((v) => new T.Vector3(...v)),
	);
	const travel = { u: 0 };
	const quality = document.createElement("button");
	quality.textContent = "4K";
	quality.setAttribute("aria-label", "4K rendering");
	document.querySelector("aside")?.prepend(quality);
	let ultra = false;
	quality.onclick = () => {
		ultra = !ultra;
		quality.setAttribute("aria-pressed", String(ultra));
		size();
	};
	function size() {
		cam.aspect = innerWidth / innerHeight;
		cam.fov = cam.aspect < 0.8 ? 70 : 54;
		cam.updateProjectionMatrix();
		r.setPixelRatio(
			ultra
				? Math.min(3840 / innerWidth, 2160 / innerHeight)
				: Math.min(devicePixelRatio, slow ? 0.8 : 1.4),
		);
		r.setSize(innerWidth, innerHeight, false);
		draw();
	}
	function draw() {
		const t = clock.value,
			u = travel.u;
		path.getPoint(u, cam.position);
		cam.lookAt(aim.getPoint(u));
		cam.rotateY(-look.x * 0.39);
		cam.rotateX(-look.y);
		hall.visible = true;
		doors.forEach((d, i) => {
			d.rotation.y =
				(i ? -1 : 1) * 1.56 * T.MathUtils.smoothstep(u, 0.31, 0.425);
			d.visible = u < 0.55;
		});
		lamp.visible = page === 4 && lit;
		lamp.position.set(0.15 * Math.sin(t), -1.64 + 0.04 * Math.sin(t * 2), 1.75);
		flame.scale.set(0.068, 0.19 + 0.025 * Math.sin(t * 12), 0.068);
		fire.intensity = 3 + Math.sin(t * 9) * 0.4;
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
		r.render(scene, cam);
	}
	function frame(ms: number) {
		if (reduced.matches || document.hidden || (!moving && ms - last < 15))
			return;
		if (!ultra && !slow && last && ms - last > 130) {
			slow = true;
			r.setPixelRatio(Math.min(0.8, 900 / innerWidth));
		}
		last = ms;
		clock.value = ms * 0.001;
		draw();
	}
	size();
	addEventListener("resize", size);
	r.setAnimationLoop(frame);
	const walk = document.querySelector("#walk") as HTMLInputElement;
	walk.oninput = () => {
		gsap.killTweensOf(travel);
		moving = false;
		travel.u = Number(walk.value) / 100;
		draw();
	};
	return (index: number, on: boolean) => {
		page = index;
		lit = on;
		const u = [0, 0.625, 0.75, 1, 0.75][index];
		walk.value = String(u * 100);
		moving = true;
		gsap.to(travel, {
			u,
			duration: reduced.matches ? 0 : Math.abs(travel.u - u) * 12,
			ease: "sine.inOut",
			overwrite: true,
			onComplete: () => {
				moving = false;
				draw();
			},
		});
		draw();
	};
}
