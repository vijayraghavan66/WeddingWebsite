import * as T from "three";

// A curved, notched rose petal. Its local resting plane is XZ.
export function shower(scene: T.Scene) {
	const geo = new T.PlaneGeometry(1, 1, 6, 5),
		p = geo.attributes.position;
	const shades = [];
	for (let i = 0; i < p.count; i++) {
		const u = p.getX(i) * 2,
			v = p.getY(i) + 0.5;
		p.setXYZ(
			i,
			u * (0.12 + 0.84 * Math.sin(2.48 * v)),
			0.32 * u * u + 0.16 * Math.cos(5 * v),
			2 * v - 1 - 0.38 * u * u * v - 0.12 * Math.exp(-22 * u * u) * v,
		);
		shades.push(0.68 + 0.32 * v, 0.41 + 0.57 * v, 0.35 + 0.65 * v);
	}
	geo.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
	geo.computeVertexNormals();
	const mat = new T.MeshStandardMaterial({
		side: T.DoubleSide,
		vertexColors: true,
		roughness: 0.64,
	});
	const mesh = new T.InstancedMesh(geo, mat, 1200),
		o = new T.Object3D();
	mesh.frustumCulled = false;
	mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
	scene.add(mesh);
	let seed = 367;
	const rand = () => {
		seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const colors = [
		0xe72146, 0xff6e81, 0xffefcf, 0xffb220, 0xf63253, 0xffcab3,
	].map((c) => new T.Color(c));
	const data = Array.from({ length: mesh.count }, (_, i) => {
		mesh.setColorAt(i, colors[Math.floor(rand() * colors.length)]);
		return {
			side: i % 2 ? 1 : -1,
			z: 63 - 3.55 * Math.floor(i / 100) + rand() * 2 - 1,
			delay: rand() * 0.67,
			lift: 2.45 + rand() * 1.68,
			reach: 1.25 + rand() * 2.84,
			phase: rand() * 6.28,
			r: 0.017 + rand() * 0.027,
			spin: rand() * 4 + 2,
		};
	});
	const launches = Array(12).fill(-100);
	let previous = 76;
	let lastUpdate = -Infinity;
	const settled = new Int8Array(mesh.count).fill(-1);
	const reset = () => {
		launches.fill(-100);
		previous = 76;
		lastUpdate = -Infinity;
		mesh.instanceMatrix.clearUpdateRanges();
		settled.fill(-1);
		for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, hidden);
		mesh.instanceMatrix.needsUpdate = true;
	};
	reset();
	const update = (z: number, t: number, still: boolean) => {
		mesh.visible = z > 25 && z < 72;
		if (!mesh.visible) {
			previous = z;
			return;
		}
		for (let j = 0; j < 12; j++) {
			const distance = z - (63 - j * 3.55);
			if (
				distance < 10 &&
				distance > 1 &&
				z < previous &&
				(previous - z > distance + 10 || t - launches[j] > 2.8)
			)
				{
				launches[j] = t - (distance < 6 ? 0.58 : 0.05);
				settled.fill(-1, j * 100, (j + 1) * 100);
			}
		}
		previous = z;
		if (!still && t - lastUpdate < 1 / 30) return;
		lastUpdate = t;
		let first = mesh.count, last = -1;
		data.forEach(({ side, z: base, delay, lift, reach, phase, r, spin }, i) => {
			const row = Math.floor(i / 100);
			const age = still || i % 5 === 0 ? 4 : (t - launches[row]) * 0.84 - delay;
			if (age < 0 || (launches[row] === -100 && !still && i % 5 !== 0)) {
				if (settled[i] !== 0) {
					mesh.setMatrixAt(i, hidden);
					settled[i] = 0;
					first = Math.min(first, i); last = Math.max(last, i);
				}
				return;
			}
			const peak = Math.sqrt((lift - 1.04) / 4.9),
				fall = 0.94 + lift * 0.16 + 0.28 * Math.sin(phase),
				duration = peak + fall;
			if (age >= duration && settled[i] === 1) return;
			settled[i] = age >= duration ? 1 : -1;
			first = Math.min(first, i); last = Math.max(last, i);
			const a = Math.min(age, duration),
				f = a / duration,
				air = 1 - T.MathUtils.smoothstep(f, 0.83, 1);
			const glide = Math.max(0, (a - peak) / fall);
			const height =
				-1.272 +
				lift -
				(a < peak ? 4.9 * (peak - a) ** 2 : lift * glide * glide * (2 - glide));
			const wave = phase + a * spin;
			o.position.set(
				side * (2.66 - reach * (1 - (1 - f) ** 2)) +
					(0.14 * Math.sin(wave) + 0.19 * Math.sin(wave * 1.9) * glide) * air,
				height,
				base + 0.37 * Math.sin(wave) + 0.31 * Math.sin(phase) * f,
			);
			o.rotation.set(
				air * (phase + spin * a + 0.68 * Math.sin(wave * 2)),
				phase + a * 3,
				air * Math.sin(spin * a + phase) * 1.6,
			);
			o.scale.setScalar(r);
			o.updateMatrix();
			mesh.setMatrixAt(i, o.matrix);
		});
		if (last >= first) {
			mesh.instanceMatrix.clearUpdateRanges();
			mesh.instanceMatrix.addUpdateRange(first * 16, (last - first + 1) * 16);
			mesh.instanceMatrix.needsUpdate = true;
		}
	};
	return Object.assign(update, { reset });
}
const hidden = new T.Matrix4().makeTranslation(0, -32, 0);
