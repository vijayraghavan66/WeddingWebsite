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
