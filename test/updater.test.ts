import assert from "node:assert/strict";
import { it } from "node:test";
import { CHECK_EVERY_MS, Updater } from "../updater.ts";

it("checks once per interval and keeps the list when a check fails", async () => {
	let checks = 0;
	let offline = false;
	const updater = new Updater([
		{
			name: "Pi",
			check: async () => {
				checks++;
				if (offline) throw new Error("offline");
				return ["a"];
			},
			update: async () => {},
		},
	]);
	await Promise.all([updater.refresh(0), updater.refresh(0)]);
	await updater.refresh(CHECK_EVERY_MS - 1);
	assert.equal(checks, 1);
	offline = true;
	await updater.refresh(CHECK_EVERY_MS);
	assert.equal(checks, 2);
	assert.deepEqual(updater.snapshot, { phase: "idle", updates: ["a"], error: null });
});

it("updates once for two presses, then lists what is left", async () => {
	let left = ["a"];
	let runs = 0;
	const updater = new Updater([
		{
			name: "Pi",
			check: async () => left,
			update: async () => {
				runs++;
				left = [];
			},
		},
	]);
	await updater.refresh();
	const phases: string[] = [];
	updater.follow((snapshot) => phases.push(snapshot.phase));
	await Promise.all([updater.update(), updater.update()]);
	assert.equal(runs, 1);
	assert.ok(phases.includes("updating"));
	assert.deepEqual(updater.snapshot, { phase: "idle", updates: [], error: null });
});

it("says why an update failed, keeps the list, and clears it on the next try", async () => {
	let broken = true;
	const updater = new Updater([
		{
			name: "Pi",
			check: async () => (broken ? ["a"] : []),
			update: async () => {
				if (broken) throw new Error("npm failed");
			},
		},
	]);
	await updater.refresh();
	await updater.update();
	assert.deepEqual(updater.snapshot, { phase: "idle", updates: ["a"], error: "Pi: npm failed" });
	broken = false;
	await updater.update();
	assert.deepEqual(updater.snapshot, { phase: "idle", updates: [], error: null });
});

it("updates only what is outdated, and one failure stops nothing else", async () => {
	const ran: string[] = [];
	const source = (name: string, outdated: boolean, broken = false) => {
		let left = outdated ? [name] : [];
		return {
			name,
			check: async () => left,
			update: async () => {
				ran.push(name);
				if (broken) throw new Error("no network");
				left = [];
			},
		};
	};
	const updater = new Updater([source("a", true, true), source("b", true), source("c", false)]);
	await updater.refresh();
	assert.deepEqual(updater.snapshot.updates, ["a", "b"]);
	await updater.update();
	assert.deepEqual(ran, ["a", "b"]);
	assert.deepEqual(updater.snapshot, { phase: "idle", updates: ["a"], error: "a: no network" });
});

it("lists the others when one check fails", async () => {
	const updater = new Updater([
		{ name: "a", check: async () => Promise.reject(new Error("offline")), update: async () => {} },
		{ name: "b", check: async () => ["b"], update: async () => {} },
	]);
	await updater.refresh();
	assert.deepEqual(updater.snapshot.updates, ["b"]);
});
