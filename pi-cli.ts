// The Pi CLI's extensions through the installed Pi. Pi has no command that only checks, so its exported package manager
// is asked in a child process, which always loads the Pi installed now.
import { existsSync, realpathSync } from "node:fs";
import { delimiter, dirname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";
import { run } from "./run.ts";

const PI_PACKAGE = normalize("@earendil-works/pi-coding-agent");
const CHECK_TIMEOUT_MS = 2 * 60_000;
const UPDATE_TIMEOUT_MS = 10 * 60_000;
const MARKER = "@@pi-extension-updates@@";

const CHECK_SCRIPT = `
const pi = await import(process.argv[1]);
const agentDir = pi.getAgentDir();
const settingsManager = pi.SettingsManager.create(agentDir, agentDir);
const manager = new pi.DefaultPackageManager({ cwd: agentDir, agentDir, settingsManager });
const updates = (await manager.checkForAvailableUpdates()).filter((u) => u.scope === "user");
console.log(${JSON.stringify(MARKER)} + JSON.stringify(updates.map((u) => u.displayName)));
`;

/** The folder of the `pi` on PATH; `undefined` when there is none. */
export function findPi(path = process.env.PATH ?? ""): string | undefined {
	for (const folder of path.split(delimiter).filter((each) => each !== "")) {
		try {
			let at = dirname(realpathSync(join(folder, "pi")));
			while (at !== dirname(at)) {
				if (at.endsWith(PI_PACKAGE) && existsSync(join(at, "dist", "index.js"))) return at;
				at = dirname(at);
			}
		} catch {
			// No `pi` in this folder.
		}
	}
	return undefined;
}

/** The names of the user's extensions with an update; none without a Pi CLI. Pinned and local ones never have one. */
export async function checkPi(): Promise<readonly string[]> {
	const pi = findPi();
	if (pi === undefined) return [];
	const entry = pathToFileURL(join(pi, "dist", "index.js")).href;
	const printed = await run(process.execPath, ["--input-type=module", "-e", CHECK_SCRIPT, entry], CHECK_TIMEOUT_MS);
	const line = printed.split("\n").find((each) => each.startsWith(MARKER));
	if (line === undefined) throw new Error("Pi did not report its extension updates.");
	return JSON.parse(line.slice(MARKER.length)) as readonly string[];
}

/** Updates every extension of the user; a project's own are left alone. */
export async function updatePi(): Promise<void> {
	const pi = findPi();
	if (pi === undefined) throw new Error("pi was not found on PATH.");
	await run(
		process.execPath,
		[join(pi, "dist", "cli.js"), "update", "--extensions", "--no-approve"],
		UPDATE_TIMEOUT_MS,
	);
}
