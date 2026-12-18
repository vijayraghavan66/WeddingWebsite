import * as T from "three";
// Cross-grain and growth rings, generated as a repeatable PBR surface.
export function teak() {
	const w = 512,
		h = 512,
		data = new Uint8Array(w * h * 4),
		height = new Uint8Array(w * h * 4);
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const u = x / w,
				v = y / h;
			const curl =
				0.025 * Math.sin(v * 6.283 * 2) + 0.013 * Math.sin(v * 6.283 * 5 + 0.7);
			const ring =
				(u + curl + 0.011 * Math.sin(6.283 * (9 * u + v))) * Math.PI * 2;
			const growth =
				0.5 + 0.5 * Math.sin(ring * 38 + 0.95 * Math.sin(ring * 8));
			const fibre =
				0.5 + 0.5 * Math.sin(ring * 145 + 0.54 * Math.sin(v * 6.283 * 3));
			const knot = 0.5 + 0.5 * Math.cos(ring * 4);
			const n =
				((Math.imul(x + 374761393, y + 668265263) ^
					Math.imul(x, 1274126177)) >>>
					0) /
				4294967295;
			const grain =
				0.63 + 0.19 * growth + 0.09 * fibre + 0.06 * knot + 0.03 * n;
			const i = (y * w + x) * 4;
			data.set(
				[
					Math.round(198 * grain),
					Math.round(148 * grain),
					Math.round(99 * grain),
					255,
				],
				i,
			);
			const bump = Math.round(112 + 65 * growth + 30 * fibre);
			height.set([bump, bump, bump, 255], i);
		}
	function texture(bytes: Uint8Array) {
		const t = new T.DataTexture(bytes, w, h);
		t.wrapS = t.wrapT = T.RepeatWrapping;
		t.generateMipmaps = true;
		t.minFilter = T.LinearMipmapLinearFilter;
		t.magFilter = T.LinearFilter;
		t.needsUpdate = true;
		return t;
	}
	const map = texture(data);
	map.colorSpace = T.SRGBColorSpace;
	return { map, bumpMap: texture(height) };
}
// A low-resolution radiance probe representing the sunset, open sky and warm architecture.
export function eveningProbe(renderer: T.WebGLRenderer) {
	const w = 128,
		h = 64,
		data = new Float32Array(w * h * 4);
	const sun = new T.Vector3(-0.5, 0.36, -0.65).normalize(),
		d = new T.Vector3();
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const phi = ((x + 0.5) / w) * Math.PI * 2,
				theta = ((y + 0.5) / h) * Math.PI;
			d.set(
				-Math.sin(theta) * Math.cos(phi),
				Math.cos(theta),
				Math.sin(theta) * Math.sin(phi),
			);
			const sky = Math.max(0, d.y),
				horizon = Math.exp(-Math.abs(d.y) * 8);
			const highlight = 5 * Math.exp(-Math.pow((1 - d.dot(sun)) / 0.008, 2));
			const wall =
				0.35 *
				Math.max(0, Math.cos(phi * 4 + 0.3)) *
				Math.exp(-Math.abs(d.y - 0.12) * 5);
			const i = (y * w + x) * 4;
			data.set(
				[
					0.08 + 0.3 * sky + 0.65 * horizon + highlight + wall,
					0.045 + 0.34 * sky + 0.29 * horizon + highlight * 0.66 + wall * 0.54,
					0.026 + 0.45 * sky + 0.12 * horizon + highlight * 0.3 + wall * 0.18,
					1,
				],
				i,
			);
		}
	const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
	t.mapping = T.EquirectangularReflectionMapping;
	t.needsUpdate = true;
	const generator = new T.PMREMGenerator(renderer),
		probe = generator.fromEquirectangular(t);
	generator.dispose();
	t.dispose();
	return probe.texture;
}
