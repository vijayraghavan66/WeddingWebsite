import { relief } from "./relief";
import { granite } from "./finish";
import { flameBatch } from "./fire";
import * as T from "three";

export function temple(scene: T.Scene, clock: { value: number }) {
	scene.fog = new T.FogExp2(0x49383a, 0.0048);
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
		frieze = box.clone(),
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
	const reliefs = [0, 1, 2].map((v) => relief(v));
	const distant = [0, 1, 2].map((v) => relief(v, 22));
	const stone = 0x9b8978,
		red = 0x8e4837,
		gold = 0xbb905d,
		cream = 0xffd598,
		blue = 0x55483c;
	function addFire(x: number, y: number, z: number, sx: number, sy: number, sz: number) {
		const c = Math.cos(angle), s = Math.sin(angle);
		fires.push({
			position: new T.Vector3(ox + (x * c + z * s) * k, y * k - 1.35, oz + (-x * s + z * c) * k),
			scale: new T.Vector3(sx * k, sy * k, sz * k),
		});
	}
	function tower(x: number, z: number, a: number, scale: number, rear = false) {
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
		for (let i = 0; i < 10; i++) {
			const w = 15 - i * 0.81,
				d = 6 - i * 0.34,
				y = 6.8 + i * 1.81;
			put(box, blue, 0, y, 0, w + 0.55, 0.31, d + 0.58);
			put(box, gold, 0, y + 0.16, 0, w + 0.29, 0.08, d + 0.35);
			put(frieze, 0x624044, 0, y + 0.99, 0, w, 1.64, d);
			for (const side of [-1, 1]) {
				for (let j = -3; j <= 3; j++) {
					const xx = (j * w) / 7;
					const front = (side * d) / 2;
					if (j !== 0) {
						const span = w / 7;
						if (rear && side === 1) {
							const outer = Math.abs(j) === 3,
								depth = outer ? 0.34 : j % 2 ? 0.15 : 0.05;
							const pigment = [0x8a684a, 0x916451, 0x647475, 0xb38f64][
								(i + Math.abs(j)) % 4
							];
							put(
								box,
								0x493635,
								xx,
								y + 0.91,
								front + depth / 2,
								span * 0.91,
								1.36,
								depth + 0.04,
							);
							put(
								distant[(i + Math.abs(j)) % 3],
								0xe9c9a8,
								xx,
								y + 0.84,
								front + depth + 0.03,
								span * 0.34,
								0.455,
								0.77,
							);
							for (const s of [-1, 1]) {
								put(
									cap,
									pigment,
									xx + s * span * 0.39,
									y + 0.89,
									front + depth,
									0.12,
									1.18,
									0.16,
								);
								put(
									box,
									gold,
									xx + s * span * 0.17,
									y + 1.39,
									front + depth,
									span * 0.42,
									0.089,
									0.26,
									-s * 0.46,
								);
							}
							put(
								box,
								pigment,
								xx,
								y + 0.41,
								front + depth,
								span * 0.92,
								0.115,
								0.46,
							);
							put(tip, gold, xx, y + 1.6, front + depth, 0.19, 0.32, 0.24);
						} else if (z === 27 && side === 1)
							(() => {
								const pigment = [0xc28f5f, 0x9d5a43, 0x68827a][(i + Math.abs(j)) % 3];
								// Deep seated niche with a halo, crown, jewelry, folded legs and carved plinth.
								put(box, 0x3b2d2c, xx, y + 0.91, front + 0.06, span * 0.78, 1.43, 0.17);
								put(reliefs[(i + Math.abs(j)) % 3], 0xffffff, xx, y + 0.96, front + 0.16, span * 0.424, 0.63, 0.32);
								put(halo, gold, xx, y + 1.08, front + 0.33, span * 0.53, 0.68, 0.28);
								put(statue, pigment, xx, y + 0.98, front + 0.44, span * 0.27, 0.39, 0.2);
								put(statue, pigment, xx, y + 0.58, front + 0.46, span * 0.31, 0.17, 0.22);
								put(statue, pigment, xx, y + 1.31, front + 0.45, span * 0.18, 0.2, 0.18);
								put(tip, gold, xx, y + 1.51, front + 0.45, span * 0.17, 0.25, 0.18);
								for (const arm of [-1, 1]) {
									put(statue, pigment, xx + arm * span * 0.2, y + 0.98, front + 0.46, span * 0.12, 0.28, 0.15, arm * 0.4);
									put(statue, gold, xx + arm * span * 0.23, y + 0.78, front + 0.52, span * 0.07, 0.065, 0.06);
									put(statue, cream, xx + arm * span * 0.075, y + 1.34, front + 0.56, span * 0.026, 0.035, 0.025);
								}
								for (let bead = -2; bead <= 2; bead++) {
									put(statue, gold, xx + bead * span * 0.075, y + 0.82, front + 0.59, span * 0.035, 0.04, 0.035);
								}
								for (const eye of [-1,1]) {
									put(statue, cream, xx+eye*span*0.055, y+1.34, front+0.595, span*0.024, 0.023, 0.018);
									put(statue, 0x251a18, xx+eye*span*0.055, y+1.34, front+0.615, span*0.011, 0.014, 0.009);
								}
								put(statue, 0xb56a45, xx, y+1.285, front+0.617, span*0.025, 0.045, 0.023);
								put(box, 0xb18a59, xx, y + 0.21, front + 0.16, span * 0.88, 0.14, 0.49);
								put(tip, gold, xx, y + 0.12, front + 0.25, span * 0.22, 0.2, 0.17);
							})();
						else
							put(ball, 0x927047, xx, y + 0.9, front, span * 0.42, 0.56, 0.16);
						for (const sign of [-1, 1]) {
							const px = xx + sign * span * 0.46;
							put(cap, 0xac845a, px, y + 0.96, front, 0.12, 1.33, 0.19);
							for (const h of [0.43, 1.44])
								put(box, 0x866042, px, y + h, front, 0.21, 0.13, 0.28);
						}
					}
					put(box, 0x554039, xx, y + 0.248, front, w / 7, 0.117, 0.66);
					put(box, 0xa57b56, xx, y + 0.35, front, w / 7, 0.074, 0.44);
					put(box, 0x51413b, xx, y + 1.619, front, w / 7, 0.132, 0.49);
					put(box, 0x98714c, xx, y + 1.69, front, w / 7, 0.06, 0.61);
				}
				put(box, red, side * w * 0.49, y + 1, 0, 0.28, 1.78, d + 0.25);
			}
			for (const side of [-1, 1])
				for (let n = -1; n <= 1; n++) {
					const x = side * (w / 2 + 0.14),
						z = n * d * 0.31;
					put(ball, blue, x, y + 1.15, z, 0.26, 0.59, d * 0.15);
					put(ball, red, x + side * 0.12, y + 0.92, z, 0.23, 0.42, 0.29);
					put(ball, gold, x + side * 0.25, y + 1.15, z, 0.17, 0.22, 0.17);
					put(box, cream, x, y + 0.45, z, 0.37, 0.12, d * 0.29);
				}
			if (rear) {
				for (const s of [-1, 1]) {
					put(box, 0x825239, s * w * 0.498, y + 0.86, 0, 0.54, 1.43, d + 0.35);
					put(box, 0xba8c56, s * w * 0.506, y + 0.45, 0, 0.66, 0.12, d + 0.59);
					put(tip, gold, s * w * 0.52, y + 1.32, d * 0.51, 0.57, 0.92, 0.59);
					put(
						ball,
						0x95704c,
						s * w * 0.52,
						y + 0.93,
						d * 0.51,
						0.28,
						0.28,
						0.28,
					);
				}
			}
			put(box, 0x201b22, 0, y + 0.88, 0, 1.12, 1.38, d + 0.08);
		}
		if (rear) {
			for (let j = -9; j <= 9; j++) {
				put(cap, 0xb27f4c, j * 0.432, 25.46, 0, 3.31, 0.068, 3.31, Math.PI / 2);
				put(ball, 0xb9854d, j * 0.432, 26.93, 0, 0.14, 0.16, 0.14);
			}
		}
		put(box, gold, 0, 25, 0, 8.75, 0.38, 3.6);
		put(cap, 0x79543c, 0, 25.37, 0, 3.2, 8.3, 3.2, Math.PI / 2);
		for (let j = -4; j <= 4; j++) {
			put(ball, gold, j * 0.95, 27, 0, 0.29, 0.39, 0.29);
			put(tip, gold, j * 0.95, 27.47, 0, 0.23, 0.6, 0.23);
		}
	}
	tower(0, 27, 0, 1);
	tower(1.75, -32, -0.13, 0.87, true);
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
			put(box, 0x8c3f28, side * 16, 4.25, 22, 17, 0.5, 5);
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
	put(box, 0x62483d, 0, -1.25, 0, 240, 1, 240);
	for (const side of [-1, 1]) {
		put(box, stone, side * 20, -0.45, 0, 22, 0.9, 56);
		put(box, stone, 0, -0.45, side * 21, 18, 0.9, 14);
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
				box,
				[0x926959, 0x976d5b, 0x8e6657][Math.abs(i * 19 + j * 7) % 3],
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
			// Temple-hall pillar faces carry a compact yali, rosette halo and bead borders.
			put(box, 0x4b3c35, x, 2.27, z + 0.34, 0.82, 2.35, 0.16);
			put(halo, gold, x, 2.87, z + 0.47, 0.64, 0.72, 0.24);
			put(statue, 0x9b7958, x, 2.31, z + 0.53, 0.25, 0.38, 0.2);
			put(statue, 0xa88a65, x, 2.72, z + 0.55, 0.31, 0.25, 0.19);
			put(statue, 0xb99569, x, 3.04, z + 0.58, 0.26, 0.25, 0.2);
			put(tip, 0xc39a62, x, 3.31, z + 0.59, 0.2, 0.35, 0.2);
			for (const side of [-1, 1]) {
				put(statue, 0x816b57, x + side * 0.22, 2.36, z + 0.54, 0.14, 0.38, 0.17, side * 0.5);
				put(statue, 0xd0aa6c, x + side * 0.11, 3.08, z + 0.73, 0.035, 0.045, 0.025);
			}
			for (let bead = -3; bead <= 3; bead++)
				put(ball, 0xc09b67, x + bead * 0.1, 1.12, z + 0.41, 0.035, 0.04, 0.03);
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
	const frontCarvings = new T.Group(),
		rearCarvings = new T.Group();
	scene.add(frontCarvings, rearCarvings);
	for (const [geo, instances] of batches) {
		const zones = new Map<string, typeof instances>();
		for (const entry of instances) {
			const m = entry[0].elements;
			const key = Math.round(m[12] / 20) + "," + Math.round(m[14] / 20);
			if (!zones.has(key)) zones.set(key, []);
			zones.get(key)?.push(entry);
		}
		for (const items of zones.values()) {
			const mat = granite();
			if (
				reliefs.includes(geo as T.PlaneGeometry) ||
				distant.includes(geo as T.PlaneGeometry)
			)
				mat.vertexColors = true;
			const mesh = new T.InstancedMesh(geo, mat, items.length);
			items.forEach(([m, c], i) => {
				mesh.setMatrixAt(i, m);
				mesh.setColorAt(i, new T.Color(c));
			});
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			if (mat.vertexColors) {
				const front = items[0][0].elements[14] > 0;
				(front ? frontCarvings : rearCarvings).add(mesh);
			} else scene.add(mesh);
		}
	}
	const fire = flameBatch(clock, scene, fires.length);
	fires.forEach(({ position, scale }, i) => { fire.setAt(i, position, scale); });
	fire.update();
	return (u: number) => {
		frontCarvings.visible = u < 0.286;
		// Avoid drawing both dense relief sets together during the portal crossing.
		rearCarvings.visible = u > 0.292;
	};
}
