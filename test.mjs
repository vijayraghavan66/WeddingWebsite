import { calendar, events } from "./content.ts";
import assert from "node:assert/strict";
import test from "node:test";
events.forEach((e, i) =>
	test(e.title[0], () => {
		assert.match(calendar(i), /DTSTART;TZID=Asia\/Kolkata:\d{8}T\d{6}\r\n/);
		assert.ok(calendar(i).includes(e.title[0]));
	}),
);
