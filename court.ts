import { blossom } from "./blossom";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import memoryOne from "./assets/photos/sample-story-01.webp?url";
import memoryTwo from "./assets/photos/sample-story-02.webp?url";
import memoryThree from "./assets/photos/sample-story-03.webp?url";
export function courtyard(
	scene: T.Scene,
	clock: { value: number },
	glow: T.Sprite,
) {
	const group = new T.Group();
	scene.add(group);
	const res = innerWidth < 700 ? 640 : 896;
	const pond = new Reflector(new T.PlaneGeometry(15, 25), {
		textureWidth: res,
		textureHeight: res,
		multisample: 0,
		color: 0x566a77,
		clipBias: 0.001,
	});
	pond.rotation.x = -Math.PI / 2;
	pond.position.y = -1.65;
	group.add(pond);
	// The projected reflection is independent of the ripple shader.
	const refresh = pond.onBeforeRender.bind(pond);
	const view = new T.Matrix4(),
		projection = new T.Matrix4();
	let sampled = -1;
	pond.onBeforeRender = (renderer, world, camera, geo, mat, batch) => {
		// Reuse the cached reflection only for genuinely stationary or subpixel camera changes.
		const a = view.elements,
			b = camera.matrixWorld.elements;
		const movement = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]);
		const rotation =
			Math.abs(a[8] - b[8]) + Math.abs(a[9] - b[9]) + Math.abs(a[10] - b[10]);
		if (
			sampled >= 0 &&
			clock.value !== 0 &&
			projection.equals(camera.projectionMatrix) &&
			movement < 0.035 &&
			rotation < 0.002 &&
			clock.value - sampled < 0.18
		)
			return;
		view.copy(camera.matrixWorld);
		projection.copy(camera.projectionMatrix);
		sampled = clock.value;
		refresh(renderer, world, camera, geo, mat, batch);
	};
	const water = pond.material as T.ShaderMaterial;
	water.uniforms.time = clock;
	water.uniforms.texel = { value: new T.Vector2(1 / res, 1 / res) };
	water.vertexShader = water.vertexShader
		.replace(
			"varying vec4 vUv;",
			"varying vec4 vUv; varying vec3 worldPoint; varying vec2 surfacePoint;",
		)
		.replace(
			"vUv = textureMatrix",
			"worldPoint=(modelMatrix*vec4(position,1.)).xyz; surfacePoint=position.xy; vUv = textureMatrix",
		);
	water.fragmentShader = `
 uniform sampler2D tDiffuse;
 uniform float time;
 uniform vec2 texel;
 varying vec4 vUv;
 varying vec3 worldPoint;
 varying vec2 surfacePoint;
 #include <logdepthbuf_pars_fragment>
 // Finite small-amplitude wave slopes in world space. Frequencies are independent of screen resolution.
 vec2 slope(vec2 p, vec2 d, float f, float a, float speed){
 return d*a*f*cos(dot(p,d)*f-time*speed);
 }
 void main(){
 #include <logdepthbuf_fragment>
 vec2 p=worldPoint.xz;
 vec2 g=slope(p,normalize(vec2(.83,.32)),2.7,.012,.79)
 +slope(p,normalize(vec2(-.31,.95)),5.2,.005,1.13)
 +slope(p,normalize(vec2(.53,-.84)),10.6,.0018,1.72);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));
 vec3 V=normalize(cameraPosition-worldPoint);
 float f=.025+.975*pow(1.-clamp(dot(N,V),0.,1.),5.);
 vec2 uv=vUv.xy/vUv.w+g*vec2(.027,.020);
 uv=clamp(uv,texel*1.5,1.-texel*1.5);
 vec3 refl=texture2D(tDiffuse,uv).rgb*.60+
 (texture2D(tDiffuse,uv+texel*vec2(.65,.35)).rgb+texture2D(tDiffuse,uv-texel*vec2(.65,.35)).rgb)*.20;
 float depth=smoothstep(0.,1.2,min(7.5-abs(surfacePoint.x),12.5-abs(surfacePoint.y)));
 vec3 colour=mix(vec3(.073,.096,.066),vec3(.025,.055,.049),depth);
 // Absorption adds colour beneath the mirror reflection and changes with the viewing angle.
 float body=.24+.71*f;
 vec3 c=mix(colour,refl*vec3(.93,.96,.91),body);
 vec3 H=normalize(V+normalize(vec3(-.44,.31,-.76)));
 float glint=pow(max(dot(N,H),0.),155.);
 c+=vec3(1.,.53,.18)*glint*.15;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
	const sun = new T.DirectionalLight(0xffc184, 3.55);
	sun.position.set(-39, 25, -33);
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	Object.assign(sun.shadow.camera, {
		left: -43,
		right: 43,
		top: 43,
		bottom: -43,
		near: 1,
		far: 130,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.normalBias = 0.035;
	sun.shadow.bias = -0.00025;
	sun.shadow.autoUpdate = false;
	sun.shadow.needsUpdate = true;
	scene.add(sun);
	const wood = 0x512314,
		gold = 0xbd792d;
	const portraits = [memoryOne, memoryTwo, memoryThree].map((url) => {
		const texture = new T.TextureLoader().load(url);
		texture.colorSpace = T.SRGBColorSpace;
		texture.anisotropy = 8;
		return texture;
	});
	const portraitFrames: { object: T.Group; z: number; shown: boolean }[] = [];
	function turned(points: number[][]) {
		return new T.LatheGeometry(
			points.map(([x, y]) => new T.Vector2(x, y)),
			24,
		);
	}
	const pillar = turned([
		[0.42, 0],
		[0.42, 0.2],
		[0.35, 0.25],
		[0.31, 0.38],
		[0.34, 0.44],
		[0.25, 0.56],
		[0.22, 1],
		[0.16, 3.5],
		[0.24, 3.58],
		[0.28, 3.7],
		[0.23, 3.8],
		[0.42, 4],
		[0.42, 4.2],
	]);
	const lamp = turned([
		[0.27, 0],
		[0.28, 0.06],
		[0.17, 0.13],
		[0.13, 0.22],
		[0.07, 0.26],
		[0.04, 0.5],
		[0.1, 0.54],
		[0.05, 0.6],
		[0.038, 0.95],
		[0.12, 1],
		[0.31, 1.08],
		[0.33, 1.13],
		[0.15, 1.1],
		[0.07, 1.14],
		[0.09, 1.28],
		[0, 1.47],
	]);
	const bloom = blossom();
	const bead = new T.SphereGeometry(1, 6, 4),
		box = new T.BoxGeometry(),
		ring = new T.TorusGeometry(1, 0.09, 6, 28);
	const batches = new Map<
		T.BufferGeometry,
		{ matrix: T.Matrix4; color: number }[]
	>();
	function add(
		shape: T.BufferGeometry,
		color: number,
		x: number,
		y: number,
		z: number,
		w = 1,
		h = w,
		d = w,
		rx = 0,
		ry = 0,
		rz = 0,
	) {
		const obj = new T.Object3D();
		obj.position.set(x, y, z);
		obj.scale.set(w, h, d);
		obj.rotation.set(rx, ry, rz, "YXZ");
		obj.updateMatrix();
		if (!batches.has(shape)) batches.set(shape, []);
		batches.get(shape)?.push({ matrix: obj.matrix, color });
	}
	for (const side of [-1, 1]) {
		add(box, 0x493533, side * 4.7, -1.63, -3, 5, 0.32, 16);
		for (const z of [23, 20, 17, 14, 3, -1, -5, -8]) {
			const x = side * 2.8;
			if (z > 10) {
				add(box, 0x69564d, side * 2.8, -1.22, z, 1.05, 0.36, 1.05);
			}
			const contact = glow.clone();
			contact.material = glow.material.clone();
			contact.material.blending = T.NormalBlending;
			contact.material.color.set(0x000000);
			contact.scale.set(1.9, 0.45, 1);
			contact.position.set(x, -1.46, z + 0.23);
			group.add(contact);
			add(pillar, wood, x, -1.5, z);
			for (const [y, r] of [
				[-1.1, 0.35],
				[-0.95, 0.28],
				[-0.5, 0.23],
				[2, 0.2],
				[2.12, 0.26],
				[2.25, 0.29],
				[2.46, 0.4],
			])
				add(ring, gold, x, y, z, r, r, r, Math.PI / 2);
			add(lamp, gold, side * 2.17, -1.5, z);
			for (const dx of [-0.265, 0.265]) {
				add(bead, 0xffdf86, side * 2.17 + dx, -0.28, z, 0.034, 0.115, 0.034);
				const halo = glow.clone();
				halo.scale.setScalar(0.78);
				halo.position.set(side * 2.17 + dx, -0.26, z + 0.05);
				group.add(halo);
			}
			for (let i = 0; i < 79; i++) {
				const u = i / 78,
					a = i * 2.4 + side * z,
					r = 0.062 + 0.012 * Math.sin(i * 19);
				add(
					bloom,
					i % 26 < 5 ? 0xf9921d : i % 26 === 6 ? 0x962133 : 0xfff4d6,
					side * u * 2.8,
					2.54 - 0.59 * 4 * u * (1 - u) + 0.033 * Math.sin(a),
					z + 0.315 + 0.044 * Math.cos(a),
					r,
					r,
					r,
					0.57 * Math.sin(a),
					0.72 * Math.cos(a),
					a,
				);
			}
			for (let j = 0; j < 4; j++)
				for (let i = 0; i < 18 + j * 5; i++) {
					const a = i * 2.4 + j;
					add(
						bloom,
						i % 15 < 3 ? 0xbf2334 : 0xfff1d4,
						side * (2.12 + j * 0.124 + 0.018 * Math.cos(a)),
						2.5 - i * 0.049,
						z + 0.32 + 0.017 * Math.sin(a),
						0.061,
						0.056,
						0.056,
						0.29,
						0.6 * Math.sin(a),
						a,
					);
				}
		}
		for (let j = 0; j < 13; j++) {
			const x = side * (1.1 + 0.75 * Math.abs(Math.sin(j * 13))),
				z = 4 - j * 0.9;
			add(bead, 0x254e36, x, -1.62, z, 0.35, 0.025, 0.28);
			for (let i = 0; i < 15; i++) {
				const a = i * 2.4,
					b = i * 0.009;
				add(
					bead,
					i < 6 ? 0xffcab4 : 0xe85c79,
					x + b * Math.sin(a),
					-1.51,
					z + b * Math.cos(a),
					0.059,
					0.16,
					0.045,
					0.3 + i * 0.064,
					a,
				);
			}
		}
	}
	for (const z of [23, 20, 17, 14, 3, -1, -5, -8]) {
		add(box, wood, 0, 2.8, z, 6.6, 0.46, 0.6);
		add(box, gold, 0, 2.59, z, 6.7, 0.055, 0.64);
	}
	// Small glazed portraits hang from brass cleats beneath the walkway garlands.
	const frameWood = new T.MeshStandardMaterial({
		color: 0x32180f,
		metalness: 0.22,
		roughness: 0.34,
	});
	const frameGold = new T.MeshStandardMaterial({
		color: 0xc3944f,
		metalness: 0.78,
		roughness: 0.24,
	});
	const printMaterials = portraits.map(
		(map) =>
			new T.MeshPhysicalMaterial({
				map,
				roughness: 0.48,
				clearcoat: 0.18,
				clearcoatRoughness: 0.42,
			}),
	);
	const boxMesh = (w: number, h: number, d: number, material: T.Material) =>
		new T.Mesh(new T.BoxGeometry(w, h, d), material);
	const photoStops = [
		{ side: -1, z: 20 },
		{ side: 1, z: 17 },
		{ side: -1, z: 14 },
		{ side: 1, z: 3 },
		{ side: -1, z: -1 },
		{ side: 1, z: -5 },
	];
	photoStops.forEach(({ side, z }, index) => {
		const portrait = new T.Group();
		portrait.position.set(side * 2.8, 0.8, z + 0.47);
		portrait.visible = false;
		portrait.add(boxMesh(1.02, 1.34, 0.12, frameWood));
		portrait.add(boxMesh(0.88, 1.2, 0.026, frameGold));
		const print = new T.Mesh(
			new T.PlaneGeometry(0.78, 1.08),
			printMaterials[index % printMaterials.length],
		);
		print.position.z = 0.078;
		portrait.add(print);
		// Raised wood moulding and a fine brass inner bead make the image read as a real framed print.
		for (const x of [-0.46, 0.46]) {
			portrait.add(boxMesh(0.065, 1.29, 0.085, frameWood).translateX(x));
			portrait.add(boxMesh(0.022, 1.18, 0.018, frameGold).translateX(x * 0.86).translateZ(0.055));
		}
		for (const y of [-0.62, 0.62]) {
			portrait.add(boxMesh(0.98, 0.065, 0.085, frameWood).translateY(y));
			portrait.add(boxMesh(0.82, 0.022, 0.018, frameGold).translateY(y * 0.87).translateZ(0.055));
		}
		for (const x of [-0.46, 0.46])
			for (const y of [-0.62, 0.62]) {
				const stud = new T.Mesh(new T.SphereGeometry(0.026, 12, 8), frameGold);
				stud.position.set(x, y, 0.064);
				portrait.add(stud);
			}
		// Two brass wall cleats and short hooks visibly carry each frame's weight.
		for (const sideOffset of [-0.34, 0.34]) {
			portrait.add(boxMesh(0.12, 0.055, 0.28, frameGold).translateX(sideOffset).translateZ(-0.15));
			const hook = new T.Mesh(new T.TorusGeometry(0.055, 0.012, 8, 20), frameGold);
			hook.position.set(sideOffset, 0.72, -0.22);
			portrait.add(hook);
		}
		portrait.traverse((part) => {
			if (part instanceof T.Mesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		group.add(portrait);
		portraitFrames.push({ object: portrait, z, shown: false });
	});
	const grain = document.createElement("canvas");
	grain.width = grain.height = 512;
	const paint = grain.getContext("2d") as CanvasRenderingContext2D;
	paint.fillStyle = "#ab927f";
	paint.fillRect(0, 0, 512, 512);
	for (let i = 0; i < 2600; i++) {
		paint.strokeStyle = i % 2 ? "#fff5cc22" : "#260e0633";
		const x = Math.random() * 512;
		paint.beginPath();
		paint.moveTo(x, 0);
		paint.bezierCurveTo(x + 9, 130, x - 8, 288, x, 512);
		paint.stroke();
	}
	const timber = new T.CanvasTexture(grain);
	for (const [shape, items] of batches) {
		const mesh = new T.InstancedMesh(
			shape,
			new T.MeshStandardMaterial({
				vertexColors: shape === bloom,
				map: shape === pillar || shape === box ? timber : null,
				metalness: shape === lamp || shape === ring ? 0.65 : 0.08,
				roughness: 0.39,
				bumpMap: shape === pillar || shape === box ? timber : null,
				bumpScale: 0.012,
				side: T.DoubleSide,
			}),
			items.length,
		);
		items.forEach(({ matrix, color }, i) => {
			mesh.setMatrixAt(i, matrix);
			mesh.setColorAt(i, new T.Color(color));
		});
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		group.add(mesh);
	}

	return (u: number) => {
		group.visible = u > 0.25;
		pond.visible = u > 0.266;
		const revealAt = [0.395, 0.42, 0.445, 0.56, 0.59, 0.62];
		for (const [index, frame] of portraitFrames.entries()) {
			if (!frame.shown && u >= revealAt[index]) {
				frame.shown = true;
				frame.object.visible = true;
			}
		}
		sun.intensity = 3.55 * T.MathUtils.smoothstep(u, 0.24, 0.31);
	};
}
