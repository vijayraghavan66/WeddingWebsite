import { silk as embroider } from "./ornament";
import * as T from "three";
import bell from "./bell.json";
import { grain } from "./finish";
import { flameBatch } from "./fire";
export function atmosphere(
	scene: T.Scene,
	glow: T.Sprite,
	reflectedLight: T.Texture,
	clock: { value: number },
) {
	const bronze = new T.MeshStandardMaterial({
		color: 0xd79b47,
		envMap: reflectedLight,
		envMapIntensity: 1.15,
		metalness: 0.46,
		roughness: 0.32,
		bumpMap: grain,
		bumpScale: 0.004,
	});
	const geo = new T.BufferGeometry();
	geo.setAttribute("position", new T.Float32BufferAttribute(bell.vertices, 3));
	geo.setIndex(bell.indices);
	geo.computeVertexNormals();
	const bells: T.Group[] = [];
	for (const z of [22.9, 17, 3, -5]) {
		const group = new T.Group();
		group.position.set(0, 2.36, z);
		const casting = new T.Mesh(geo, bronze);
		casting.scale.setScalar(0.64);
		const clapper = new T.Mesh(new T.SphereGeometry(0.077, 14, 10), bronze);
		clapper.position.y = -0.386;
		const chain = new T.Mesh(
			new T.CylinderGeometry(0.018, 0.018, 0.53, 8),
			bronze,
		);
		chain.position.y = -0.075;
		group.add(casting, chain, clapper);
		scene.add(group);
		bells.push(group);
	}
	const lights = [
		[-2.1, 1.4, 29],
		[2.1, 1.4, 29],
		[0, 1.65, 18],
		[0, 1.4, -7],
		[0, 1.3, 2],
	].map(([x, y, z]) => {
		const light = new T.PointLight(0xffa148, 4.6, 5.2, 1.8);
		light.position.set(x, y, z);
		scene.add(light);
		return light;
	});
	const drapes: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>[] = [];
	for (const side of [-1, 1]) {
		for (const z of [-5, -8]) {
			const fabric = new T.PlaneGeometry(1, 1, 36, 32);
			const silk = new T.MeshStandardMaterial({
				color: 0x88112b,
				side: T.DoubleSide,
				roughness: 0.48,
				bumpMap: grain,
				bumpScale: 0.007,
			});
			embroider(silk);
			const panel = new T.Mesh(fabric, silk);
			panel.position.set(side * 2, 0, z);
			panel.userData.side = side;
			scene.add(panel);
			drapes.push(panel);
		}
		for (let i = 0; i < 2; i++) {
			const ring = new T.Mesh(
				new T.TorusGeometry(0.205, 0.041, 10, 36),
				bronze,
			);
			ring.position.set(side * 0.48, 1.2, 27.24);
			if (!i) continue;
			// Knockers follow the door leaves.
			const leaf = scene.children.find(
				(o) => o.position.z === 27 && Math.sign(o.position.x) === side,
			);
			if (leaf) {
				ring.position.set(-side * 1.82, 2.53, 0.27);
				leaf.add(ring);
			}
		}
	}
	const sparks = new T.BufferGeometry(),
		xyz = new Float32Array(600 * 3);
	for (let i = 0; i < 600; i++)
		xyz.set(
			[
				Math.sin(453 * i) * 6,
				Math.sin(i * 12) * 2.5 + 1,
				((i * 7.341) % 39) - 10,
			],
			3 * i,
		);
	sparks.setAttribute("position", new T.BufferAttribute(xyz, 3));
	const dust = new T.Points(
		sparks,
		new T.PointsMaterial({
			color: 0xffcf86,
			size: 0.055,
			map: glow.material.map,
			transparent: true,
			opacity: 0.85,
			depthWrite: false,
			blending: T.AdditiveBlending,
		}),
	);
	scene.add(dust);
	const floats = new T.Group();
	scene.add(floats);
	const count = 300,
		base = new T.InstancedMesh(
			new T.CylinderGeometry(0.125, 0.054, 0.076, 10),
			bronze,
			count,
		);
	floats.add(base);
	const flames = flameBatch(clock, floats, count);
	const halos = new T.BufferGeometry(),
		points = new Float32Array(count * 3);
	for (let i = 0; i < count; i++)
		points.set(
			[Math.sin(i * 132.78) * 6.5, -1.48, 4.25 + ((i * 3.126) % 7.2)],
			i * 3,
		);
	halos.setAttribute("position", new T.BufferAttribute(points, 3));
	floats.add(
		new T.Points(
			halos,
			new T.PointsMaterial({
			size: 0.24,
				map: glow.material.map,
				transparent: true,
				blending: T.AdditiveBlending,
				depthWrite: false,
				color: 0xff8c3b,
			}),
		),
	);
	const dummy = new T.Object3D();
	const birds = new T.Group();
	scene.add(birds);
	const wing = new T.BufferGeometry();
	wing.setAttribute(
		"position",
		new T.Float32BufferAttribute(
			[
				0, 0, 0, 0.32, 0.09, 0.03, 0.82, 0.27, 0.18, 0.32, 0.09, 0.03, 0, 0,
				0.19, 0, 0, 0,
			],
			3,
		),
	);
	const feather = new T.MeshBasicMaterial({
		color: 0x2a2026,
		side: T.DoubleSide,
	});
	for (let i = 0; i < 14; i++)
		for (const side of [-1, 1]) {
			const w = new T.Mesh(wing, feather);
			w.scale.x = side;
			w.position.set(i * 1.33, 14 + Math.sin(i * 7) * 2, -6 + Math.cos(i) * 4);
			birds.add(w);
		}
	let lastCloth = -Infinity;
	return (t: number, progress: number, lit: boolean) => {
		birds.position.x = ((t * 2.3) % 134) - 72;
		birds.children.forEach((w, i) => {
			w.rotation.z = w.scale.x * 0.48 * Math.sin(5 * t + Math.floor(i / 2));
		});
		dust.position.set(
			0.34 * Math.sin(t * 0.4),
			0.23 * Math.sin(t * 0.6),
			0.24 * Math.cos(t),
		);
		bells.forEach((g, i) => {
			g.visible = progress > 0.24;
			g.rotation.z = 0.085 * Math.sin(t * 1.9 + i);
		});
		lights.forEach((l, i) => {
			l.intensity = (i === 3 ? 6.2 : 3.6) * (1 + 0.045 * Math.sin(t * 7 + i));
		});
		const updateCloth = t === 0 || t - lastCloth >= 1 / 30;
		if (updateCloth) lastCloth = t;
		for (const panel of drapes) {
			const wasVisible = panel.visible;
			panel.visible = progress > 0.24;
			if (!panel.visible || (!updateCloth && wasVisible)) continue;
			const { position: p, uv } = panel.geometry.attributes;
			for (let i = 0; i < p.count; i++) {
				const u = uv.getX(i),
					v = uv.getY(i),
					tie = Math.exp(-((v - 0.39) ** 2) * 23);
				p.setXYZ(
					i,
					panel.userData.side *
						((u - 0.5) * (1.4 - tie) + tie * 0.56 - 0.56 * v * v),
					-1.32 + v * 3.88,
					0.135 * Math.sin(u * 32 + v * 1.6) +
						0.095 * Math.sin(t * 1.6 + v * 5) * (1 - v),
				);
			}
			p.needsUpdate = true;
			panel.geometry.computeVertexNormals();
		}
		floats.visible = progress > 0.9 && lit;
		if (floats.visible) {
			for (let i = 0; i < count; i++) {
				const x = Math.sin(i * 132.78) * 6.5,
					z = 4.25 + ((i * 3.126) % 7.2),
					y = -1.6 + 0.023 * Math.sin(t * 1.5 + i);
				dummy.position.set(x, y, z);
				dummy.scale.setScalar(1);
				dummy.updateMatrix();
				base.setMatrixAt(i, dummy.matrix);
				flames.setAt(i, new T.Vector3(x, y + 0.095, z), new T.Vector3(0.39, 0.44 + 0.04 * Math.sin(t * 8 + i), 0.39));
			}
			base.instanceMatrix.needsUpdate = true;
			flames.update();
		}
	};
}
