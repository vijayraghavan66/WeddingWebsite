import * as T from "three";
// Nested lotus whorls, beaded halo and fluted spandrels cut into one relief.
export function relief(variant: number, segments = 38) {
	const geo = new T.PlaneGeometry(2, 2, segments, segments),
		p = geo.attributes.position;
	const colors = [];
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i),
			y = p.getY(i),
			r = Math.hypot(x, y),
			a = Math.atan2(y, x);
		const ridge = (distance: number, width: number) =>
			Math.exp(-(distance ** 2) / width ** 2);
		const lobe = (n: number, theta: number) =>
			Math.pow(0.5 + 0.5 * Math.cos(n * a + theta), 0.52);
		const rim = Math.max(Math.abs(x), Math.abs(y));
		const h =
			0.32 * ridge(r, 0.17) +
			0.235 * ridge(r - 0.32, 0.18) * lobe(7 + variant, 0) +
			0.18 * ridge(r - 0.57, 0.185) * lobe(12 + variant * 2, 2) +
			0.1 * ridge(r - 0.75, 0.034) +
			0.16 * ridge(r - 0.84, 0.063) * lobe(24, 0) +
			0.085 * ridge(r - 0.928, 0.032) +
			0.13 * ridge(rim - 0.975, 0.045) +
			0.13 * ridge(r - 1.115, 0.105) * lobe(28, 0);
		p.setZ(i, h);
		const c = new T.Color(
			r < 0.175 || (r > 0.71 && r < 0.91)
				? 0xd7aa68
				: r < 0.49
					? [0xbb6449, 0x719e98, 0xcb8f59][variant]
					: r < 0.735
						? [0x547775, 0x995b48, 0x617789][variant]
						: 0x735045,
		);
		c.multiplyScalar(0.19 + Math.min(1, h * 5.6));
		colors.push(c.r, c.g, c.b);
	}
	geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
	geo.computeVertexNormals();
	return geo;
}
