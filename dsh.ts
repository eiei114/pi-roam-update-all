// DSH has no updater. Here each version has a folder of its own (`~/.local/share/dsh-<version>`), which `dsh` on PATH and
// `~/.local/share/dsh` link to: a new one is installed beside the old, tried, and only then linked. What runs from the old
// folder goes on, and the old folder stays, to go back to.
import { existsSync, realpathSync } from "node:fs";
import { mkdir, readlink, rename, rm, symlink, writeFile } from "node:fs/promises";
import { basename, delimiter, dirname, join, sep } from "node:path";
import { run } from "./run.ts";
import { versionIn } from "./version.ts";

const INSIDE = join(sep, "node_modules", "@deepseek-ai", "dsh", sep);

/** The version's folder the `dsh` at `path` runs from; `undefined` when it was installed in another way. */
export function dshRoot(path: string): string | undefined {
	const real = realpathSync(path);
	const at = real.indexOf(INSIDE);
	const root = real.slice(0, Math.max(at, 0));
	return basename(root).startsWith("dsh-") ? root : undefined;
}

export async function installDsh(path: string, version: string, npm: string | undefined, timeout: number) {
	const old = dshRoot(path);
	if (old === undefined) throw new Error(`${path} is not in a folder of its version.`);
	if (npm === undefined) throw new Error("npm was not found on PATH.");
	const root = join(dirname(old), `dsh-${version}`);
	// This Node, as DSH needs a newer one than the first on PATH may be.
	const env = { ...process.env, PATH: `${dirname(process.execPath)}${delimiter}${process.env.PATH ?? ""}` };
	if (!existsSync(root)) {
		const partial = `${root}.partial`;
		await rm(partial, { recursive: true, force: true });
		await mkdir(partial);
		const manifest = { private: true, dependencies: { "@deepseek-ai/dsh": version } };
		await writeFile(join(partial, "package.json"), JSON.stringify(manifest));
		const install = [realpathSync(npm), "install", "--no-audit", "--no-fund"];
		await run(process.execPath, install, timeout, { cwd: partial, env });
		await rename(partial, root);
	}
	const bin = join("node_modules", ".bin", "dsh");
	const said = versionIn(await run(join(root, bin), ["--version"], 60_000, { env }));
	if (said !== version) throw new Error(`${root} is ${said}, not ${version}.`);
	for (const link of [join(dirname(old), "dsh"), path]) await relink(link, old, root);
}

/** Points a link into the old folder at the same place in the new one, in one step; anything else is left alone. */
async function relink(link: string, old: string, root: string): Promise<void> {
	const target = await readlink(link).catch(() => undefined);
	if (target === undefined) return;
	const [from, to] = target.startsWith(sep) ? [old, root] : [basename(old), basename(root)];
	if (target !== from && !target.startsWith(from + sep)) return;
	const next = `${link}.next`;
	await rm(next, { force: true });
	await symlink(to + target.slice(from.length), next);
	await rename(next, link);
}
