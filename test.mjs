import { calendar, events } from "./content.ts";
import assert from "node:assert/strict";
import test from "node:test";
events.forEach((e, i) =>
	test(e.title[0], () => {
		assert.match(calendar(i), /DTSTART;TZID=Asia\/Kolkata:\d{8}T\d{6}\r\n/);
		assert.ok(calendar(i).includes(e.title[0]));
	}),
);
import { drawingSize } from "./resolution.ts";
test("UHD respects orientation and aspect", () => {
	assert.deepEqual(drawingSize(360, 640, 3, true), [2160, 3840]);
	assert.deepEqual(drawingSize(1280, 720, 1, true), [3840, 2160]);
	assert.deepEqual(drawingSize(390, 844, 3, true), [1774, 3840]);
	assert.deepEqual(drawingSize(390, 844, 3, false), [1170, 2532]);
	assert.deepEqual(drawingSize(390, 844, 3, true, 2048), [946, 2048]);
});
import * as THREE from "three";
import { shower } from "./shower.ts";
test("petal prewarming does not consume real entrance launches", () => {
	const scene = new THREE.Scene();
	const update = shower(scene);
	const mesh = scene.children[0];
	update(60, 0, true);
	update.reset();
	update(76, 0, false);
	update(60, 1, false);
	const m = new THREE.Matrix4();
	mesh.getMatrixAt(0, m);
	assert.ok(m.elements[13] > -32, "ground petals initialize");
	let airborne = 0;
	for (let i = 1; i < mesh.count; i++) {
		mesh.getMatrixAt(i, m);
		if (m.elements[13] > -1.2) airborne++;
	}
	assert.ok(airborne > 0, "the first actual approach launches petals");
	const version = mesh.instanceMatrix.version;
	update(59.99, 1.01, false);
	assert.equal(mesh.instanceMatrix.version, version, "do not upload again within 30 Hz interval");
	update(59.98, 1.05, false);
	assert.ok(mesh.instanceMatrix.version > version, "simulation resumes after the interval");
	assert.ok(mesh.instanceMatrix.updateRanges.length > 0);
});
