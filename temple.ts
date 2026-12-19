import type { HeritageKit } from "./heritage";
import reliefPositions from "./assets/visual-master/tower-reliefs.json";
import { granite } from "./finish";
import { flameBatch } from "./fire";
import { applyRoyalBake, type RoyalBake } from "./lighting";
import * as T from "three";

export function temple(scene: T.Scene, clock: { value: number }, kit: HeritageKit, bake: RoyalBake) {
	scene.fog = new T.FogExp2(0x514b51, 0.0042);
	const sky = new T.Mesh(
		new T.SphereGeometry(230, 48, 24),
		new T.ShaderMaterial({
			side: T.BackSide,
			depthWrite: false,
			vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}`,
			fragmentShader: `varying vec3 v;void main(){vec3 d=normalize(v);float s=length(d-normalize(vec3(-.183,.255,-1.)));float horizon=1.-smoothstep(-.08,.28,d.y);vec3 c=mix(vec3(.055,.09,.19),vec3(.58,.29,.21),horizon);float dusk=exp(-pow((d.y-.08)*13.,2.));c+=vec3(.28,.12,.07)*dusk;c+=vec3(.46,.2,.075)*(.011/(s+.026)+.24*(1.-smoothstep(.022,.028,s)));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
		}),
	);
	scene.add(sky);
	const box = new T.BoxGeometry(),
		floorbox = box.clone(),
		ball = new T.SphereGeometry(1, 7, 5),
		statue = new T.SphereGeometry(1, 18, 12),
		cap = new T.CylinderGeometry(0.5, 0.5, 1, 8),
		tip = new T.ConeGeometry(0.5, 1, 10),
		halo = new T.TorusGeometry(0.5, 0.09, 7, 20),
		foliage = new T.SphereGeometry(1, 18, 12);
	const batches = new Map<T.BufferGeometry, Array<[T.Matrix4, number]>>();
	const fires: { position: T.Vector3; scale: T.Vector3 }[] = [];
	let ox = 0,
		oz = 0,
		angle = 0,
		k = 1;
	function put(
		shape: T.BufferGeometry,
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		turn = 0,
	) {
		const m = new T.Matrix4()
			.makeRotationY(angle)
			.multiply(new T.Matrix4().makeTranslation(x * k, y * k, z * k))
			.multiply(new T.Matrix4().makeRotationZ(turn))
			.scale(new T.Vector3(w * k, h * k, d * k));
		m.elements[12] += ox;
		m.elements[14] += oz;
		m.elements[13] -= 1.35;
		if (!batches.has(shape)) batches.set(shape, []);
		batches.get(shape)?.push([m, color]);
	}
	const crowns: { mesh: T.Group; z: number }[] = [];
	const stone = 0x9b8978,
		red = 0x766056,
		gold = 0x9a7c56,
		cream = 0xd3c3ad,
		blue = 0x55483c;
	function addFire(x: number, y: number, z: number, sx: number, sy: number, sz: number) {
		const c = Math.cos(angle), s = Math.sin(angle);
		fires.push({
			position: new T.Vector3(ox + (x * c + z * s) * k, y * k - 1.35, oz + (-x * s + z * c) * k),
			scale: new T.Vector3(sx * k, sy * k, sz * k),
		});
	}
	function tower(x: number, z: number, a: number, scale: number) {
		ox = x;
		oz = z;
		angle = a;
		k = scale;
		for (const side of [-1, 1]) {
			put(box, stone, side * 4.8, 3, 0, 5, 6, 5);
			for (let j = 0; j < 5; j++)
				put(
					box,
					j % 2 ? stone : 0x58423e,
					side * (2.55 + j * 1.06),
					3,
					0,
					0.52,
					6,
					5.56,
				);
			for (const y of [0.35, 0.9, 4.9, 5.4])
				put(box, 0x392c2c, side * 4.8, y, 0, 5.25, 0.24, 5.85);
		}
		put(box, stone, 0, 6, 0, 15, 1.3, 6);
		// Overlap the irregular scan crop with stepped masonry cornices.
		// Avoid sky slivers through the base of the textured crown.
		put(box, 0xb6a68b, 0, 6.75, 0, 15.6, .55, 6.55);
		put(box, stone, 0, 7.10, 0, 15.1, .28, 6.25);
		// The hero tower uses the original detailed stone master; other gates
		// use a dedicated 18k LOD. The sculptural normal bake is shared.
		const hero = z === 27;
		const root = new T.Group();
		const crown = (hero ? kit.TowerCrown : kit.TowerFar).clone();
		const size = crown.geometry.boundingBox!.getSize(new T.Vector3());
		root.position.set(x, 5.8 * scale + (scale - 1) * 1.35, z);
		root.rotation.y = a;
		root.scale.set(15.45 * scale / size.x, 20.25 * scale / size.y, 6.4 * scale / size.z);
		crown.castShadow = crown.receiveShadow = true;
		root.add(crown);
		// Blender -Y is glTF +Z. Only the front-facing reliefs are mounted
		// on the approach. Distant silhouettes retain central reliefs.
		const placements = reliefPositions.filter(([px, , pz, side]) =>
			hero ? side === -1 : side === -1 && Math.abs(px) < .5 && pz > 2);
		// Concentrate the original high-detail mesh in prominent central niches.
		// Other figures retain the same scanned normal/albedo on the lower LOD.
		const detail = placements.filter(([px, , pz, , size]) => hero && Math.abs(px) < 1.0 && size > .7 && pz < 14);
		const distant = placements.filter(p => !detail.includes(p));
		for (const [sculpture, points, near] of [[kit.Sculpture, detail, true], [kit.SculptureFar, distant, false]] as const) {
			if (!points.length) continue;
			const sculptures = new T.InstancedMesh(sculpture.geometry, sculpture.material, points.length);
			const matrix = new T.Matrix4(), position = new T.Vector3(), rotation = new T.Quaternion(), scaling = new T.Vector3(), vertical = new T.Vector3(0, 1, 0);
			points.forEach(([px, py, pz, , size], i) => {
				const variation = Math.sin(px * 9.7 + pz * 3.8);
				rotation.setFromAxisAngle(vertical, variation * .13);
				matrix.compose(position.set(px, pz, -py), rotation, scaling.set(size * (1 + variation * .08), size, size));
				sculptures.setMatrixAt(i, matrix);
				const stone = .77 + .18 * (variation * .5 + .5);
				sculptures.setColorAt(i, new T.Color().setRGB(stone, stone * (.97 + .02 * variation), stone * .93));
			});
			sculptures.castShadow = near; sculptures.receiveShadow = true;
			root.add(sculptures);
		}
		scene.add(root);
		crowns.push({ mesh: root, z });
	}
	tower(0, 27, 0, 1);
	tower(1.75, -32, -0.13, 0.87);
	for (const s of [-1, 1]) tower(s * 29, 0, Math.PI / 2, 0.81);
	k = 1;
	ox = oz = 0;
	for (let i = 0; i < 4; i++) {
		angle = (i * Math.PI) / 2;
		for (const side of [-1, 1]) {
			put(box, cream, side * 18.5, 1.6, 28, 22, 3.2, 1);
			for (let j = 0; j < 22; j++)
				put(box, red, side * (8 + j), 1.58, 28, 0.47, 3.14, 1.04);
			put(box, stone, side * 18.5, 3.25, 28, 22, 0.36, 1.45);
			put(box, 0x745a43, side * 16, 4.25, 22, 17, 0.5, 5);
			for (let j = 0; j < 8; j++) {
				const x = side * (8.7 + j * 2.09);
				for (const z of [20, 23.8]) {
					put(box, stone, x, 2, z, 0.52, 4, 0.52);
					for (const y of [0.32, 3.5, 3.97])
						put(box, 0x463533, x, y, z, 0.89, 0.34, 0.89);
					addFire(x, 0.8, z - 0.4, 0.38, 0.68, 0.38);
				}
			}
		}
	}
	angle = 0;
	put(floorbox, 0xa89985, 0, -1.25, 0, 240, 1, 240);
	for (const side of [-1, 1]) {
		put(floorbox, 0xc6bba8, side * 20, -0.45, 0, 22, 0.9, 56);
		put(floorbox, 0xc6bba8, 0, -0.45, side * 21, 18, 0.9, 14);
		for (let i = 0; i < 6; i++) {
			put(
				box,
				i % 2 ? 0x886953 : stone,
				side * (7.3 + i * 0.32),
				-0.32 + i * 0.065,
				0,
				0.34,
				0.26,
				28,
			);
			put(
				box,
				stone,
				0,
				-0.32 + i * 0.065,
				side * (11.9 + i * 0.35),
				15,
				0.25,
				0.37,
			);
		}
		for (let j = 0; j < 40; j++)
			addFire(side * 7.5, 0.01, j * 0.58 - 11.3, 0.22, 0.48, 0.22);
	}
	for (let i = 0; i < 5; i++)
		put(
			box,
			i % 2 ? gold : red,
			0,
			0.07 + i * 0.13,
			-9,
			7 - i * 0.35,
			0.15,
			4 - i * 0.32,
		);
	for (let i = 0; i < 7; i++)
		put(
			box,
			i % 2 ? 0xf7b94c : 0x983c23,
			0,
			4.35 + i * 0.4,
			-8,
			8 - i * 0.86,
			0.45,
			5 - i * 0.5,
		);
	put(ball, gold, 0, 7.3, -8, 0.52, 0.77, 0.52);
	for (let i = 0; i < 150; i++) {
		const a = i * 2.4,
			r = 90 + (i % 39);
		put(
			ball,
			0x544452,
			Math.sin(a) * r,
			-1,
			Math.cos(a) * r,
			19,
			5 + 10 * Math.sin(i) ** 2,
			15,
		);
	}
	for (let i = 0; i < 95; i++) {
		const a = i * 2.4,
			r = 41 + (i % 17),
			x = Math.sin(a) * r,
			z = Math.cos(a) * r;
		if (Math.abs(x) < 10 && z > 0) continue;
			put(cap, 0x49372f, x, 3, z, 0.38, 7, 0.38);
		for (let j = 0; j < 6; j++)
			put(
				foliage,
				[0x3d5940, 0x4b6142, 0x344b3b][(j + i) % 3],
				x + Math.sin(j * 1.13) * 2.05,
				5 + Math.sin(i * 32) * 2 + j * 0.34,
				z + Math.cos(j * 1.13) * 2.05,
				2.8 + 0.14 * Math.sin(i + j),
				2.25 + 0.12 * Math.cos(i * 3 + j),
				2.7,
			);
	}
	for (let i = -14; i < 15; i++)
		for (let j = -14; j < 15; j++) {
			if (Math.abs(i) < 5 && Math.abs(j) < 7) continue;
			put(
				floorbox,
				[0x877967, 0x897d70, 0x7b7062][Math.abs(i * 19 + j * 7) % 3],
				2 * i,
				0.015,
				2 * j,
				1.98,
				0.05,
				1.98,
			);
		}
	for (const side of [-1, 1]) {
		for (let j = 0; j < 7; j++) {
			const x = side * 12,
				z = j * 3.65 - 12;
			put(box, stone, x, 0.25, z, 1.2, 0.45, 1.2);
			put(cap, stone, x, 2.33, z, 0.64, 4, 0.64);
			for (const y of [0.6, 1, 3.85, 4.12])
				put(cap, gold, x, y, z, 0.85, 0.12, 0.85);
			put(box, red, x, 4.5, z, 1.5, 0.5, 1.5);
			// Scan-derived sculptural capital in a stone niche, replacing
			// the former sphere-built approximation.
			put(box, 0x6b5a49, x, 2.26, z + 0.34, 0.82, 1.65, 0.14);
			put(kit.SculptureFar.geometry, 0xffffff, x, 1.57, z + 0.48, .79, 1.38, .78);

		}
		put(box, stone, side * 12, 4.91, -1, 2, 0.43, 24);
		put(box, gold, side * 0.72, 0.94, -9, 1.35, 0.44, 1.2);
		put(box, 0x90162a, side * 0.72, 1.23, -9, 1.27, 0.18, 1.12);
		put(ball, 0x98192b, side * 0.72, 1.65, -9.48, 0.66, 0.86, 0.12);
		for (let i = 0; i < 25; i++) {
			const a = (i * Math.PI) / 24;
			put(
				ball,
				gold,
				side * 0.72 + 0.67 * Math.cos(a),
				1.65 + 0.84 * Math.sin(a),
				-9.46,
				0.064,
				0.064,
				0.07,
			);
		}
	}
	// The photographed PBR textures use world-aligned tiling so large walls
	// and galleries never stretch a single texel across the architecture.
	function tiled(source: T.MeshStandardMaterial, scale: number) {
		const mat = source.clone();
		for (const tex of [mat.map, mat.normalMap, mat.roughnessMap]) {
			if (!tex) continue;
			tex.wrapS = tex.wrapT = T.RepeatWrapping;
			tex.needsUpdate = true;
		}
		mat.onBeforeCompile = (shader) => {
			shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
				vec3 pos=(instanceMatrix*vec4(position,1.)).xyz;
				vec3 n=abs(mat3(instanceMatrix)*normal);
				vec2 tiledUv=(n.y>max(n.x,n.z)?pos.xz:(n.x>n.z?pos.zy:pos.xy))*${scale.toFixed(3)};
				vMapUv=tiledUv;vNormalMapUv=tiledUv;vRoughnessMapUv=tiledUv;`);
		};
		mat.customProgramCacheKey = () => "heritage-tile-" + scale;
		return mat;
	}
	const stonePBR=tiled(kit.GalleryStone.material,.48), floorPBR=tiled(kit.Paving.material,.36);
	applyRoyalBake(stonePBR,bake,"bounce");applyRoyalBake(floorPBR,bake,"floor");
	for (const [geo, instances] of batches) {
		const zones = new Map<string, typeof instances>();
		for (const entry of instances) {
			const m = entry[0].elements;
			const key = Math.round(m[12] / 20) + "," + Math.round(m[14] / 20);
			if (!zones.has(key)) zones.set(key, []);
			zones.get(key)?.push(entry);
		}
		for (const items of zones.values()) {
			const mat = geo === floorbox ? floorPBR : geo === box ? stonePBR : geo === kit.SculptureFar.geometry ? kit.SculptureFar.material : granite();

			const mesh = new T.InstancedMesh(geo, mat, items.length);
			items.forEach(([m, c], i) => {
				mesh.setMatrixAt(i, m);
				mesh.setColorAt(i, new T.Color(c));
			});
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			scene.add(mesh);
		}
	}
	const fire = flameBatch(clock, scene, fires.length);
	fires.forEach(({ position, scale }, i) => { fire.setAt(i, position, scale); });
	fire.update();
	return (u: number) => {
		for (const { mesh, z } of crowns) mesh.visible = z === 27 ? u < .286 : z < -20 ? u > .27 : true;
	};
}
