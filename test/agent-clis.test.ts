// The CLIs against stand-in programs in a folder of the test's own.
import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, readlink, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, it } from "node:test";
import { type AgentCli, sourceOf } from "../agent-clis.ts";
import { dshRoot, installDsh } from "../dsh.ts";

const folder = await realpath(await mkdtemp(join(tmpdir(), "agent-clis-")));
after(() => rm(folder, { recursive: true, force: true }));

async function program(path: string, version: string): Promise<string> {
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `#!/bin/sh\necho "tool ${version}"\n`);
	await chmod(path, 0o755);
	return path;
}

const cli = (update: AgentCli["update"], latest: string | undefined = "1.1.0"): AgentCli => ({
	name: "Tool",
	program: "tool",
	latest: async () => latest,
	update,
});

it("tells an update by its versions, and none once it is installed", async () => {
	const path = await program(join(folder, "a", "tool"), "1.0.0");
	const source = sourceOf(
		cli((at, latest) => program(at, latest)),
		() => path,
	);
	assert.deepEqual(await source.check(), ["Tool 1.0.0 → 1.1.0"]);
	await source.update();
	assert.deepEqual(await source.check(), []);
});

it("has no update for a CLI that is not installed, or not in a way it can update", async () => {
	const path = await program(join(folder, "b", "tool"), "1.0.0");
	const never = async () => assert.fail("updated");
	assert.deepEqual(await sourceOf(cli(never), () => undefined).check(), []);
	const unknown: AgentCli = { ...cli(never), latest: async () => undefined };
	assert.deepEqual(await sourceOf(unknown, () => path).check(), []);
});

it("fails when the updater ends well but the version stayed", async () => {
	const path = await program(join(folder, "c", "tool"), "1.0.0");
	await assert.rejects(
		sourceOf(
			cli(async () => {}),
			() => path,
		).update(),
		/still 1\.0\.0/,
	);
});

const INSIDE = "node_modules/@deepseek-ai/dsh/lib/bin.js";
const BIN = "node_modules/.bin/dsh";

/** A `dsh-1.0.0` with its two links, and an npm that installs a DSH which says it is `said`. */
async function dshHome(name: string, said: string) {
	const share = join(folder, name);
	const old = join(share, "dsh-1.0.0");
	await program(join(old, INSIDE), "1.0.0");
	await mkdir(join(old, "node_modules/.bin"));
	await symlink("../@deepseek-ai/dsh/lib/bin.js", join(old, BIN));
	await symlink("dsh-1.0.0", join(share, "dsh"));
	const path = join(share, "launcher");
	await symlink(join(old, BIN), path);
	const npm = join(share, "npm-cli.js");
	await writeFile(
		npm,
		`const fs = require("node:fs");
		fs.mkdirSync("node_modules/@deepseek-ai/dsh/lib", { recursive: true });
		fs.mkdirSync("node_modules/.bin");
		fs.writeFileSync("${INSIDE}", "#!/bin/sh\\necho ${said}\\n", { mode: 0o755 });
		fs.symlinkSync("../@deepseek-ai/dsh/lib/bin.js", "${BIN}");`,
	);
	return { share, old, path, npm };
}

it("installs a DSH beside the old one and moves both links", async () => {
	const { share, old, path, npm } = await dshHome("dsh-ok", "1.1.0");
	await installDsh(path, "1.1.0", npm, 10_000);
	assert.equal(dshRoot(path), join(share, "dsh-1.1.0"));
	assert.equal(await readlink(join(share, "dsh")), "dsh-1.1.0");
	assert.equal(await realpath(join(old, INSIDE)), join(old, INSIDE));
});

it("leaves the links on the old DSH when the new one does not run as itself", async () => {
	const { share, old, path, npm } = await dshHome("dsh-bad", "9.9.9");
	await assert.rejects(installDsh(path, "1.1.0", npm, 10_000), /is 9\.9\.9/);
	assert.equal(dshRoot(path), old);
	assert.equal(await readlink(join(share, "dsh")), "dsh-1.0.0");
});
