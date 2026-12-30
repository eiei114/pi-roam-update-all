// What the page tests' servers start with: a PATH whose only `pi` is a stand-in, and none of the agent CLIs. So a test
// asks no registry, and a press updates nothing of this machine.
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import type { FakePi } from "./foot.node.ts";

/** What this plugin asks of Pi's package manager, answered from the state file. */
const INDEX = `
import { readFileSync } from "node:fs";
const { updates } = JSON.parse(readFileSync(process.env.FAKE_PI_STATE, "utf8"));
export const getAgentDir = () => import.meta.dirname;
export const SettingsManager = { create: () => ({}) };
export class DefaultPackageManager {
	checkForAvailableUpdates = async () => updates.map((displayName) => ({ displayName, scope: "user" }));
}
`;

/** `pi update --extensions`: slow enough to be seen, then done or failed. */
const CLI = `
import { readFileSync, writeFileSync } from "node:fs";
if (process.argv.slice(2, 4).join(" ") !== "update --extensions") throw new Error("not an update");
await new Promise((resolve) => setTimeout(resolve, 300));
const { fails } = JSON.parse(readFileSync(process.env.FAKE_PI_STATE, "utf8"));
if (fails) {
	console.error(fails);
	process.exit(1);
}
writeFileSync(process.env.FAKE_PI_STATE, JSON.stringify({ updates: [] }));
`;

export async function server() {
	const folder = await mkdtemp(join(tmpdir(), "foot-pi-"));
	const dist = join(folder, "node_modules", "@earendil-works", "pi-coding-agent", "dist");
	const bin = join(folder, "bin");
	const state = join(folder, "state.json");
	await mkdir(dist, { recursive: true });
	await mkdir(bin);
	await writeFile(join(folder, "package.json"), '{ "type": "module" }');
	await writeFile(join(dist, "index.js"), INDEX);
	await writeFile(join(dist, "cli.js"), CLI);
	await symlink(join(dist, "cli.js"), join(bin, "pi"));
	await writeFile(state, JSON.stringify({ updates: [] } satisfies FakePi));
	return {
		env: { PATH: [bin, "/usr/bin", "/bin"].join(delimiter), FAKE_PI_STATE: state },
		close: () => rm(folder, { recursive: true, force: true }),
	};
}
