import { blossom } from "./blossom";
import * as T from "three";
import { grain } from "./finish";
// Repeated cast lotus petals, bead moulding, and deep recessed panel frames.
export function carving(
	leaf: T.Group,
	side: number,
	reflectedLight: T.Texture,
) {
	const wood = new T.MeshStandardMaterial({
		color: 0x471c11,
		roughness: 0.6,
		map: grain,
	});
	const gilt = new T.MeshStandardMaterial({
		color: 0xe8b663,
		envMap: reflectedLight,
		envMapIntensity: 0.85,
		metalness: 0.56,
		roughness: 0.27,
		bumpMap: grain,
		bumpScale: 0.003,
	});
	const petals = new T.InstancedMesh(
		new T.SphereGeometry(1, 8, 5),
		gilt,
		15 * 24,
	);
	const trim = new T.InstancedMesh(new T.BoxGeometry(), wood, 15 * 8);
	const rims = new T.InstancedMesh(
		new T.TorusGeometry(0.225, 0.012, 6, 40),
		gilt,
		15,
	);
	const o = new T.Object3D();
	for (let i = 0; i < 15; i++) {
		const x = -side * (0.45 + (i % 3) * 0.69),
			y = 0.62 + Math.floor(i / 3) * 1.03;
		o.rotation.set(0, 0, 0);
		o.scale.setScalar(1);
		o.position.set(x, y, 0.143);
		o.updateMatrix();
		rims.setMatrixAt(i, o.matrix);
		for (let j = 0; j < 24; j++) {
			const a = (j * Math.PI) / 6,
				r = j < 12 ? 0.154 : 0.257;
			o.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.138);
			o.rotation.z = a;
			o.scale.set(j < 12 ? 0.064 : 0.021, j < 12 ? 0.032 : 0.021, 0.023);
			o.updateMatrix();
			petals.setMatrixAt(i * 24 + j, o.matrix);
		}
		for (let j = 0; j < 8; j++) {
			const v = j % 2,
				sign = j % 4 < 2 ? -1 : 1,
				s = j < 4 ? 1 : 0.89;
			o.position.set(
				x + sign * v * 0.287 * s,
				y + sign * (1 - v) * 0.451 * s,
				j < 4 ? 0.12 : 0.107,
			);
			o.rotation.z = 0;
			o.scale.set(v ? 0.032 : 0.602 * s, v ? 0.93 * s : 0.032, 0.078);
			o.updateMatrix();
			trim.setMatrixAt(i * 8 + j, o.matrix);
		}
	}
	leaf.add(petals, trim, rims);
}
export function silk(mat: T.MeshStandardMaterial) {
	mat.onBeforeCompile = (s) => {
		s.fragmentShader = s.fragmentShader.replace(
			"#include <color_fragment>",
			`#include <color_fragment>
vec2 st=vBumpMapUv;
float edge=min(st.x,1.-st.x);
float filigree=sin(260.*st.y+sin(st.x*125.)*2.);
float stripe=step(edge,.045)+step(abs(edge-.062),.004)+step(abs(edge-.084),.009)*step(0.,filigree);
float stitch=step(.94,sin(155.*st.y)*cos(55.*st.x));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.49,.115),clamp(.85*stripe+.57*stitch,0.,1.));`,
		);
	};
}
export function mandapam(scene: T.Group) {
	const sphere = new T.SphereGeometry(1, 7, 5),
		groups = new Map<number, T.Matrix4[]>();
	const brass = 0xffc566;
	function bead(
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h = w,
		d = w,
	) {
		const a = x * 41 + y * 56;
		const m = new T.Matrix4();
		if (color !== brass)
			m.makeRotationFromEuler(
				new T.Euler(0.38 * Math.sin(a), 0.5 * Math.cos(a), a),
			);
		m.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
		if (!groups.has(color)) groups.set(color, []);
		groups.get(color)?.push(m);
	}
	// Cascading strands and two strings of roses behind the couple.
	for (let j = -29; j <= 29; j++) {
		const x = j * 0.088,
			drop = 0.52 + 0.25 * Math.cos(x * 4) + 0.13 * Math.sin(j * 4.7);
		for (let i = 0; i < drop * 20; i++)
			bead(
				i % 9 === 8 ? brass : 0xffedce,
				x,
				2.5 - 0.05 * i,
				-10.05,
				0.036,
				0.05,
				0.037,
			);
		for (let n = 0; n < 2; n++) {
			const y = 1.8 + n * 0.19 - 0.41 * Math.cos(x * 2.35);
			bead(n ? 0xf2b14a : 0xca2246, x, y, -9.94, 0.067);
		}
	}
	for (const side of [-1, 1]) {
		const x = side * 0.72;
		for (let j = -3; j <= 3; j++)
			for (let i = 0; i < 4; i++) {
				const u = j * 0.134,
					v = 0.02 + i * 0.17 + 0.065 * (j % 2);
				bead(
					brass,
					x + u,
					v,
					-9.48 +
						0.125 *
							Math.sqrt(
								Math.max(0.01, 1 - (u / 0.66) ** 2 - ((v - 0.3) / 0.86) ** 2),
							),
					0.019,
				);
			}
		for (const sign of [-1, 1]) {
			const a = x + 0.58 * sign;
			bead(brass, a, 0.09, -8.82, 0.062, 0.48, 0.062);
			bead(brass, a, 0.38, -8.89, 0.083, 0.082, 0.52);
			bead(brass, a, 0.4, -8.39, 0.091);
		}
		for (let i = 0; i < 25; i++) {
			bead(brass, x - 0.625 + i * 0.052, -0.22, -8.39, 0.032, 0.048, 0.036);
			for (let j = 0; j < 3; j++)
				bead(
					[0x991838, 0xf08e25, 0xffdfb1][(i + j) % 3],
					side * (1.41 + 0.074 * i),
					-0.68 + 0.08 * j + 0.055 * Math.sin(i * 7),
					-7.47 + j * 0.065,
					0.082,
				);
		}
	}
	const bloom = blossom();
	for (const [color, matrices] of groups) {
		const mesh = new T.InstancedMesh(
			color === brass ? sphere : bloom,
			new T.MeshStandardMaterial({
				vertexColors: color !== brass,
				side: T.DoubleSide,
				color,
				roughness: color === brass ? 0.3 : 0.72,
				metalness: color === brass ? 0.44 : 0,
			}),
			matrices.length,
		);
		matrices.forEach((m, i) => {
			mesh.setMatrixAt(i, m);
		});
		scene.add(mesh);
	}
	const backing = new T.Mesh(
		new T.PlaneGeometry(6, 4.25),
		new T.MeshStandardMaterial({
			color: 0x520e20,
			map: grain,
			roughness: 0.66,
		}),
	);
	backing.position.set(0, 0.6, -10.18);
	scene.add(backing);
}
