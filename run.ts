import { type ExecFileOptions, execFile } from "node:child_process";
import { homedir } from "node:os";
import { stripVTControlCharacters } from "node:util";

/** Runs a program to its end and answers what it printed; a failure says the last lines of its complaint. */
export function run(
	program: string,
	args: readonly string[],
	timeout: number,
	options: Pick<ExecFileOptions, "cwd" | "env"> = {},
): Promise<string> {
	return new Promise((resolve, reject) => {
		const all = { cwd: homedir(), timeout, windowsHide: true, maxBuffer: 16 * 1024 * 1024, ...options };
		const child = execFile(program, args, { ...all, encoding: "utf8" }, (error, stdout, stderr) => {
			if (error === null) return resolve(stdout);
			const said = stripVTControlCharacters(stderr).trim().split("\n").slice(-3).join("\n");
			reject(new Error((said || error.message).slice(0, 1000)));
		});
		// Nobody is there to answer a question.
		child.stdin?.end();
	});
}
