import { blossom } from "./blossom";
import { flameBatch } from "./fire";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import memoryOne from "./assets/photos/sample-story-01.webp?url";
import memoryTwo from "./assets/photos/sample-story-02.webp?url";
import memoryThree from "./assets/photos/sample-story-03.webp?url";
export async function courtyard(
	scene: T.Scene,
	clock: { value: number },
	glow: T.Sprite,
) {
	const group = new T.Group();
	scene.add(group);
	const res = innerWidth < 700 ? 384 : 512;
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
		const moving = movement > 0.012 || rotation > 0.0015;
		const refreshInterval = moving ? 0.09 : 0.5;
		if (
			sampled >= 0 &&
			clock.value !== 0 &&
			projection.equals(camera.projectionMatrix) &&
			clock.value - sampled < refreshInterval &&
			movement < 0.16 && rotation < 0.025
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
	const sun = new T.DirectionalLight(0x8998c7, 1.35);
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
	const portraits = await Promise.all(
		[memoryOne, memoryTwo, memoryThree].map((url) =>
			new T.TextureLoader().loadAsync(url),
		),
	);
	portraits.forEach((texture) => {
		texture.colorSpace = T.SRGBColorSpace;
		texture.anisotropy = 8;
	});
	const hangingPhotos: {
		object: T.Group;
		cord: T.Mesh;
		z: number;
		phase: number;
		baseYaw: number;
		baseRoll: number;
		end: number;
	}[] = [];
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
		[0.33, 0.035], [0.34, 0.075], [0.28, 0.105], [0.21, 0.15],
		[0.16, 0.21], [0.11, 0.25], [0.075, 0.31], [0.055, 0.37],
		[0.05, 0.49], [0.067, 0.54], [0.05, 0.59], [0.05, 0.87],
		[0.065, 0.92], [0.09, 0.97], [0.15, 1.0], [0.25, 1.04],
		[0.31, 1.09], [0.34, 1.14], [0.32, 1.17], [0.27, 1.16],
		[0.2, 1.11], [0.14, 1.07], [0.075, 1.045], [0, 1.04],
	]);
	const bloom = blossom();
	const firePositions: { position: T.Vector3; scale: T.Vector3 }[] = [];
	const pathLights: { light: T.PointLight; phase: number }[] = [];
	const bead = new T.SphereGeometry(1, 6, 4),
		box = new T.BoxGeometry(),
		ring = new T.TorusGeometry(1, 0.09, 6, 28),
		lip = new T.TorusGeometry(1, 0.035, 8, 40),
		spout = new T.ConeGeometry(0.5, 1, 8),
		oilSurface = new T.CircleGeometry(1, 32),
		flute = new T.CylinderGeometry(0.006, 0.006, 1, 6),
		wick = new T.CylinderGeometry(0.012, 0.016, 0.05, 7);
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
			const lampX = side * 2.17;
			add(lamp, gold, lampX, -1.5, z);
			for (const [y, r] of [[-1.43, 0.29], [-1.35, 0.19], [-1.27, 0.075], [-1.12, 0.055], [-0.99, 0.05], [-0.63, 0.05], [-0.56, 0.08], [-0.46, 0.15]] as const)
				add(ring, 0xd29a4b, lampX, y, z, r, r, r, Math.PI / 2);
			for (let fluteIndex = 0; fluteIndex < 12; fluteIndex++) {
				const a = fluteIndex * Math.PI / 6;
				add(flute, 0xc18a43, lampX + Math.cos(a) * 0.054, -0.87, z + Math.sin(a) * 0.054, 1, 0.43, 1);
			}
			add(oilSurface, 0x24160d, lampX, -0.405, z, 0.19, 0.19, 0.012, -Math.PI / 2);
			add(lip, 0xe3b05c, lampX, -0.36, z, 0.325, 0.325, 0.325, -Math.PI / 2);
			for (let beadIndex = 0; beadIndex < 20; beadIndex++) {
				const a = beadIndex * Math.PI / 10;
				add(bead, beadIndex % 4 ? 0xc99046 : 0xf0c979, lampX + Math.cos(a) * 0.31, -0.36, z + Math.sin(a) * 0.31, 0.022, 0.018, 0.022);
			}
			for (let wickIndex = 0; wickIndex < 5; wickIndex++) {
				const a = wickIndex * Math.PI * 2 / 5 + Math.PI / 2,
					spoutX = lampX + Math.cos(a) * 0.29,
					spoutZ = z + Math.sin(a) * 0.29,
					wickX = lampX + Math.cos(a) * 0.38,
					wickZ = z + Math.sin(a) * 0.38;
				add(spout, 0xb77932, spoutX, -0.39, spoutZ, 0.055, 0.105, 0.055, Math.PI / 2, a);
				add(wick, 0x21150e, wickX, -0.365, wickZ, 1, 1, 1);
				firePositions.push({ position: new T.Vector3(wickX, -0.34, wickZ), scale: new T.Vector3(0.82, 0.86, 0.82) });
			}
			const lampGlow = glow.clone();
			lampGlow.material = glow.material.clone();
			lampGlow.material.color.set(0xff922f);
			lampGlow.material.opacity = 0.14;
			lampGlow.scale.set(0.34, 0.34, 1);
			lampGlow.position.set(lampX, -0.1, z + 0.05);
			group.add(lampGlow);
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
	// Sparse, low point lights create separate warm pools across the procession path.
	for (const side of [-1, 1]) for (const [i, z] of [19, 11, 3, -5].entries()) {
		// Inverse-square warm spill from the paired oil lamps at the runner's edge.
		const light = new T.PointLight(0xffad62, 22, 8.5, 2);
		light.position.set(side * 2.17, -0.14, z);
		group.add(light);
		pathLights.push({ light, phase: i * 1.7 + side });
	}
	const flames = flameBatch(clock, group, firePositions.length);
	firePositions.forEach(({ position, scale }, i) => { flames.setAt(i, position, scale); });
	flames.update();
	for (const z of [23, 20, 17, 14, 3, -1, -5, -8]) {
		add(box, wood, 0, 2.8, z, 6.6, 0.46, 0.6);
		add(box, gold, 0, 2.59, z, 6.7, 0.055, 0.64);
	}
	// Matte Polaroid paper and little wooden pegs hang directly from the flower strings.
	const paper = new T.MeshStandardMaterial({
		color: 0xfff7e9,
		roughness: 0.82,
	});
	const pegWood = new T.MeshStandardMaterial({
		color: 0x83532d,
		roughness: 0.72,
	});
	const pegBrass = new T.MeshStandardMaterial({
		color: 0xd3a85e,
		metalness: 0.72,
		roughness: 0.32,
	});
	const photoTwine = new T.MeshStandardMaterial({
		color: 0x94704a,
		roughness: 0.92,
	});
	const printMaterials = portraits.map(
		(map) =>
			new T.MeshPhysicalMaterial({
				map,
				roughness: 0.64,
				clearcoat: 0.08,
				clearcoatRoughness: 0.6,
			}),
	);
	const boxMesh = (w: number, h: number, d: number, material: T.Material) =>
		new T.Mesh(new T.BoxGeometry(w, h, d), material);
	// Eight prints are already hung when the entrance opens: two at each real garland span.
	// They are visible as the entrance opens and leave only after the camera passes their row.
	const photoRows = [
		{ z: 23, end: 0.36 },
		{ z: 20, end: 0.41 },
		{ z: 17, end: 0.46 },
		{ z: 14, end: 0.51 },
	];
	const portraitIndices = [0, 1, 1, 2, 2, 0, 0, 2];
	photoRows.forEach(({ z, end }, row) => {
		for (let pair = 0; pair < 2; pair++) {
			const index = row * 2 + pair;
			const portraitIndex = portraitIndices[index];
			const side = pair ? 1 : -1;
			const x = side * 1.08;
			const lineU = Math.abs(x) / 2.8;
			const garlandY = 2.54 - 0.59 * 4 * lineU * (1 - lineU);
			const cardTopY = 1.85 - 0.7 + 1.34 / 2;
			const cordLength = Math.max(0.09, garlandY - cardTopY);
			// A real short tie joins the hanging peg to the sagging flower line above it.
			const cord = new T.Mesh(
				new T.CylinderGeometry(0.009, 0.009, 1, 7),
				photoTwine,
			);
			cord.scale.y = cordLength;
			cord.position.set(x, (garlandY + cardTopY) / 2, z + 0.36);
			cord.castShadow = true;
			cord.visible = true;
			group.add(cord);
			// Keep the print forward-facing, just outside the carpet's walking line.
			const photo = new T.Group();
			photo.userData.photoIndex = portraitIndex;
			photo.position.set(x, 1.85, z + 0.37);
			photo.rotation.y = -side * 0.11;
			photo.visible = true;
			// A compact portrait print hangs just off the processional path at eye level.
			const card = new T.Group();
			card.userData.photoIndex = portraitIndex;
			card.position.y = -0.7;
			photo.add(card);
			photo.userData.card = card;
			card.add(boxMesh(1.04, 1.34, 0.045, paper));
			const print = new T.Mesh(
				new T.PlaneGeometry(0.87, 0.82),
				printMaterials[portraitIndex],
			);
			print.position.set(0, 0.13, 0.029);
			card.add(print);
			// Split wooden peg and brass spring sit on the print's top edge.
			card.add(boxMesh(0.18, 0.14, 0.095, pegWood).translateY(0.59));
			for (const sideOffset of [-0.036, 0.036]) {
				card.add(
					boxMesh(0.05, 0.16, 0.045, pegWood)
						.translateX(sideOffset)
						.translateY(0.55),
				);
			}
			const spring = new T.Mesh(
				new T.TorusGeometry(0.025, 0.008, 7, 14),
				pegBrass,
			);
			spring.position.set(0, 0.53, 0.055);
			card.add(spring);
			photo.traverse((part) => {
				if (part instanceof T.Mesh) {
					part.castShadow = true;
					part.receiveShadow = true;
				}
			});
			group.add(photo);
			hangingPhotos.push({
				object: photo,
				cord,
				z,
				phase: index * 1.71,
				baseYaw: photo.rotation.y,
				baseRoll: side * 0.012,
				end,
			});
		}
	});
	const grain = document.createElement("canvas");
	grain.width = grain.height = 512;
	const paint = grain.getContext("2d") as CanvasRenderingContext2D;
	paint.fillStyle = "#ab927f";
	paint.fillRect(0, 0, 512, 512);
	// Hand-laid finish: fine mineral flecks beneath a few long, subtle grain lines.
	for (let i = 0; i < 8200; i++) {
		paint.fillStyle = i % 3 ? "#ead8c014" : "#28181218";
		const x = Math.random() * 512, y = Math.random() * 512, size = 0.35 + Math.random() * 1.3;
		paint.fillRect(x, y, size, size);
	}
	for (let i = 0; i < 390; i++) {
		paint.strokeStyle = i % 2 ? "#fff5cc15" : "#260e061f";
		const x = Math.random() * 512;
		const y = Math.random() * 512;
		paint.beginPath();
		paint.moveTo(x, y);
		paint.bezierCurveTo(x + 9, y + 34, x - 8, y + 82, x, y + 128);
		paint.stroke();
	}
	const timber = new T.CanvasTexture(grain);
	timber.colorSpace = T.SRGBColorSpace;
	for (const [shape, items] of batches) {
		const material = shape === oilSurface
			? new T.MeshPhysicalMaterial({ color: 0x24160d, roughness: 0.2, metalness: 0.14, clearcoat: 0.5, side: T.DoubleSide })
			: new T.MeshStandardMaterial({
				vertexColors: shape === bloom,
				map: shape === pillar || shape === box ? timber : null,
				metalness: shape === lamp || shape === ring || shape === lip ? 0.72 : 0.08,
				roughness: shape === lamp || shape === ring || shape === lip ? 0.3 : 0.55,
				bumpMap: shape === pillar || shape === box || shape === lamp || shape === ring || shape === lip ? timber : null,
				bumpScale: shape === lamp || shape === ring || shape === lip ? 0.0035 : 0.014,
				side: T.DoubleSide,
			});
		const mesh = new T.InstancedMesh(
			shape,
			material,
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

	const playback = ((u: number, cameraZ: number) => {
		group.visible = u > 0.25;
		// Hold the costly planar reflection until the guest has cleared the gate.
		pond.visible = u > 0.43;
		if (!pond.visible) sampled = -1;
		for (const photo of hangingPhotos) {
			const stillAhead = u < photo.end;
			const wake = Math.exp(-(((cameraZ - photo.z - 1) / 2.3) ** 2));
			// They are in the scene while the doors open; motion is only a soft, physical swing.
			photo.object.visible = u >= 0.245 && stillAhead;
			photo.cord.visible = u >= 0.245 && stillAhead;
			photo.object.rotation.z =
				photo.baseRoll +
				0.036 * Math.sin(clock.value * 1.12 + photo.phase) +
				0.012 * Math.sin(clock.value * 2.1 + photo.phase * 1.3) +
				wake * 0.07 * Math.sin(clock.value * 2.3 + photo.phase);
			photo.object.rotation.y =
				photo.baseYaw +
				0.032 * Math.sin(clock.value * 0.78 + photo.phase) +
				wake * 0.1 * Math.sin(clock.value * 1.8 + photo.phase);
			photo.object.rotation.x =
				0.01 * Math.sin(clock.value * 1.56 + photo.phase) +
				wake * 0.025 * Math.sin(clock.value * 2.6 + photo.phase);
		}
		sun.intensity = 1.35 * T.MathUtils.smoothstep(u, 0.24, 0.31);
		pathLights.forEach(({ light, phase }) => {
			light.intensity = 21.2 + 0.8 * Math.sin(clock.value * 8.2 + phase) + 0.42 * Math.sin(clock.value * 13.1 + phase);
		});
	}) as ((u: number, cameraZ: number) => void) & { photoTargets: T.Group[] };
	playback.photoTargets = hangingPhotos.map((photo) => photo.object);
	return playback;
}
