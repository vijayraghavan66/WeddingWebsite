import * as T from "three";

export function bakeHeritageGeometry(source: T.BufferGeometry, world: T.Matrix4) {
	const geometry = source.clone();
	// Meshopt quantizes position/normal attributes to integer arrays. Applying
	// a world matrix in place would clamp transformed coordinates back into
	// the quantized range, producing stretched or collapsed meshes.
	for (const name of ["position", "normal", "tangent"]) {
		const attr = geometry.getAttribute(name);
		if (!attr) continue;
		const values = new Float32Array(attr.count * attr.itemSize);
		for (let i = 0; i < attr.count; i++) {
		values[i * attr.itemSize] = attr.getX(i);
		values[i * attr.itemSize + 1] = attr.getY(i);
		values[i * attr.itemSize + 2] = attr.getZ(i);
			if (attr.itemSize === 4) values[i * attr.itemSize + 3] = attr.getW(i);
		}
		geometry.setAttribute(name, new T.BufferAttribute(values, attr.itemSize));
	}
	geometry.applyMatrix4(world);
	geometry.computeBoundingBox();
	geometry.computeBoundingSphere();
	return geometry;
}
