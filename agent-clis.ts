// The agent CLIs of this machine: which version is there, which is the newest, and how each is updated. One that is not
// installed (or not in the way its updater here knows) has no updates.
import { existsSync, realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { dshRoot, installDsh } from "./dsh.ts";
import { run } from "./run.ts";
import type { Source } from "./updater.ts";
import { isNewer, versionIn } from "./version.ts";

const ANSWER_MS = 30_000;
const UPDATE_MS = 15 * 60_000;

export type AgentCli = {
	readonly name: string;
	readonly program: string;
	/** The newest version there is for the program at `path`; `undefined`: not one this can update. */
	readonly latest: (path: string) => Promise<string | undefined>;
	readonly update: (path: string, latest: string) => Promise<unknown>;
};

/** The program on PATH, as it is called there (a link stays a link). */
export function onPath(program: string, is = (_path: string) => true): string | undefined {
	return (process.env.PATH ?? "")
		.split(delimiter)
		.filter((folder) => folder !== "")
		.map((folder) => join(folder, program))
		.find((each) => existsSync(each) && is(each));
}

/** npm's own script, past the stand-ins that version managers put on PATH. */
const npm = () => onPath("npm", (path) => realpathSync(path).endsWith("npm-cli.js"));

async function get(url: string): Promise<Response> {
	const response = await fetch(url, { signal: AbortSignal.timeout(ANSWER_MS) });
	if (!response.ok) throw new Error(`${url} answered ${response.status}`);
	return response;
}

const versionAt = async (url: string) => ((await (await get(url)).json()) as { readonly version: string }).version;

/** The channel `claude update` follows, from the person's settings. */
async function claudeChannel(): Promise<"stable" | "latest"> {
	try {
		const settings = JSON.parse(await readFile(join(homedir(), ".claude", "settings.json"), "utf8"));
		return settings.autoUpdatesChannel === "stable" ? "stable" : "latest";
	} catch {
		return "latest";
	}
}

const CLIS: readonly AgentCli[] = [
	{
		name: "Claude Code",
		program: "claude",
		latest: async () =>
			(await get(`https://downloads.claude.ai/claude-code-releases/${await claudeChannel()}`)).text(),
		update: (path) => run(path, ["update"], UPDATE_MS),
	},
	{
		// Homebrew's: asked for the cask's version, which can come later than OpenAI's release. `codex update` would restart
		// its background server too, under work that runs there.
		name: "Codex",
		program: "codex",
		latest: async (path) =>
			realpathSync(path).includes("/Caskroom/codex/")
				? versionAt("https://formulae.brew.sh/api/cask/codex.json")
				: undefined,
		update: () => {
			const env = { ...process.env, HOMEBREW_NO_INSTALL_CLEANUP: "1", HOMEBREW_NO_ENV_HINTS: "1" };
			return run(onPath("brew") ?? "brew", ["upgrade", "--cask", "codex"], UPDATE_MS, { env });
		},
	},
	{
		name: "fx",
		program: "fx",
		latest: async () => (await get("https://releases.fx.sh/latest.txt")).text(),
		update: (path) => run(path, ["upgrade"], UPDATE_MS),
	},
	{
		name: "DSH",
		program: "dsh",
		latest: async (path) =>
			dshRoot(path) === undefined ? undefined : versionAt("https://registry.npmjs.org/@deepseek-ai/dsh/latest"),
		update: (path, latest) => installDsh(path, latest, npm(), UPDATE_MS),
	},
	{
		name: "Antigravity",
		program: "agy",
		// What Antigravity's own installer reads.
		latest: () => {
			const platform = `${process.platform}_${process.arch === "x64" ? "amd64" : process.arch}`;
			const updater = "https://antigravity-cli-auto-updater-974169037036.us-central1.run.app";
			return versionAt(`${updater}/manifests/${platform}.json`);
		},
		update: (path) => run(path, ["update"], UPDATE_MS),
	},
];

/** A CLI as a source of at most one update, told as `Codex 1.0.0 → 1.1.0`. */
export function sourceOf(cli: AgentCli, find: (program: string) => string | undefined = onPath): Source {
	const installed = async (path: string) => versionIn(await run(path, ["--version"], ANSWER_MS));
	async function outdated() {
		const path = find(cli.program);
		if (path === undefined) return undefined;
		const [now, newest] = await Promise.all([installed(path), cli.latest(path)]);
		if (newest === undefined) return undefined;
		const latest = versionIn(newest);
		return isNewer(latest, now) ? { path, now, latest } : undefined;
	}
	return {
		name: cli.name,
		check: async () => {
			const found = await outdated();
			return found === undefined ? [] : [`${cli.name} ${found.now} → ${found.latest}`];
		},
		update: async () => {
			const found = await outdated();
			if (found === undefined) return;
			await cli.update(found.path, found.latest);
			// An updater may end well without having updated.
			const now = await installed(found.path);
			if (isNewer(found.latest, now)) throw new Error(`still ${now} after its update to ${found.latest}`);
		},
	};
}

export const AGENT_CLIS: readonly Source[] = CLIS.map((cli) => sourceOf(cli));
