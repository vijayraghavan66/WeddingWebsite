import * as T from "three";
// Two offset whorls of folded petals. Darker bases shade the flower throat.
export function blossom() {
	const points: number[] = [],
		colors: number[] = [],
		indices: number[] = [];
	for (let j = 0; j < 8; j++) {
		const a = 2.39996 * j,
			s = j < 5 ? 1 : 0.66;
		const start = points.length / 3;
		for (let k = 0; k <= 3; k++)
			for (let i = -1; i <= 1; i++) {
				const u = k / 3,
					r = s * (0.05 + 0.99 * u - 0.15 * i * i * u),
					x = i * s * (0.05 + 0.49 * Math.sin(u * 2.6));
				points.push(
					r * Math.sin(a) + x * Math.cos(a),
					r * Math.cos(a) - x * Math.sin(a),
					-0.58 +
						u * (1.08 + (j % 3) * 0.11) +
						(j < 5 ? 0 : 0.36) +
						0.12 * i * i -
						0.34 * u ** 4,
				);
				const shade = 0.38 + 0.58 * u + 0.04 * (j % 3) - 0.08 * i * i;
				colors.push(shade, shade * 0.98, shade * 0.94);
				if (k < 3 && i < 1) {
					const n = start + k * 3 + i + 1;
					indices.push(n, n + 1, n + 3, n + 1, n + 4, n + 3);
				}
			}
	}
	const geo = new T.BufferGeometry();
	geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
	geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
	geo.setIndex(indices);
	geo.computeVertexNormals();
	return geo;
}
