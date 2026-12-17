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
		cam = new T.PerspectiveCamera(53.13, 1, 0.1, 80);
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const loader = new T.TextureLoader(),
		clock = { value: 0 };
	function texture(url: string) {
		const map = loader.load(url, () => draw());
		map.colorSpace = T.SRGBColorSpace;
		return map;
	}
	const garden = new T.Mesh(
		new T.PlaneGeometry(35.56, 20),
		new T.ShaderMaterial({
			uniforms: { photo: { value: texture(court) }, t: clock },
			vertexShader:
				"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader: `
varying vec2 v;uniform sampler2D photo;uniform float t;
void main(){vec2 p=v;float a=smoothstep(.0,.14,.27-p.y);
p.y+=a*.0025*sin(p.y*290.+t*2.+sin(p.x*58.+t))*cos(p.x*25.+t);
p.x+=a*.001*sin(p.y*550.+t);gl_FragColor=texture2D(photo,p);
#include <colorspace_fragment>
}`,
		}),
	);
	garden.position.z = -10;
	scene.add(garden);
	const doors = [-1, 1].map((side) => {
		const map = texture(door);
		map.repeat.x = 0.5;
		map.offset.x = side < 0 ? 0 : 0.5;
		const pivot = new T.Group(),
			panel = new T.Mesh(
				new T.BoxGeometry(1, 1, 0.012),
				new T.MeshBasicMaterial({ map }),
			);
		panel.position.x = -side * 0.5;
		pivot.add(panel);
		scene.add(pivot);
		pivot.position.z = 4;
		return pivot;
	});
	const brass = new T.MeshStandardMaterial({
		color: 0xffab42,
		metalness: 0.57,
		roughness: 0.29,
		side: T.DoubleSide,
	});
	scene.add(new T.HemisphereLight(0xffefcc, 0x663311, 1.7));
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
	function size() {
		cam.aspect = innerWidth / innerHeight;
		garden.scale.setScalar(Math.max(1, cam.aspect / 1.77));
		cam.updateProjectionMatrix();
		r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.4 : 1.6));
		r.setSize(innerWidth, innerHeight, false);
		const h = 6 * Math.max(1, cam.aspect / 1.78);
		doors.forEach((d, i) => {
			d.scale.set(h * 0.89, h, 1);
			d.position.x = (i ? 1 : -1) * h * 0.89;
		});
		draw();
	}
	function draw() {
		const t = clock.value;
		hall.visible = cam.position.z < 9.99;
		cam.rotation.y += ((page ? -look.x : 0) * 0.32 - cam.rotation.y) * 0.12;
		cam.rotation.x += ((page ? -look.y : 0) - cam.rotation.x) * 0.12;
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
		if (
			reduced.matches ||
			document.hidden ||
			(!page && !moving) ||
			ms - last < 29
		)
			return;
		if (!slow && page && last && ms - last > 110) {
			slow = true;
			r.setPixelRatio(Math.min(0.85, 850 / innerWidth));
		}
		last = ms;
		clock.value = ms * 0.001;
		draw();
	}
	cam.position.z = 10;
	size();
	addEventListener("resize", size);
	r.setAnimationLoop(frame);
	const walk = document.querySelector("#walk") as HTMLInputElement;
	walk.oninput = () => {
		gsap.killTweensOf(cam.position);
		moving = false;
		cam.position.z = 7 - Number(walk.value) * 0.115;
		draw();
	};
	return (index: number, on: boolean) => {
		page = index;
		walk.value = String((7 - [10, 6.8, 2.1, -3.3, 6.2][index]) / 0.115);
		moving = true;
		lit = on;
		const duration = reduced.matches ? 0 : 1.65;
		doors.forEach((d, i) => {
			gsap.to(d.rotation, {
				y: index ? (i ? 1 : -1) * 1.58 : 0,
				duration,
				ease: "power2.inOut",
				overwrite: true,
			});
		});
		gsap.to(cam.position, {
			x: [0, 0, -0.55, 0, 0][index],
			z: [10, 6.8, 2.1, -3.3, 6.2][index],
			y: [0, 0.1, -0.42, 0.2, -0.32][index],
			duration,
			ease: "sine.inOut",
			onComplete: () => {
				moving = false;
				draw();
			},
			overwrite: true,
		});
		draw();
	};
}
