/** The first version in what a program or a server says (`codex-cli 0.180.0`, `v0.0.21`). */
export function versionIn(text: string): string {
	const found = /\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/.exec(text);
	if (found === null) throw new Error(`no version in ${JSON.stringify(text.slice(0, 200))}`);
	return found[0];
}

/** Whether version `a` comes after `b`, by the rules of semver: `1.0.0-rc.2` after `1.0.0-rc.1`, before `1.0.0`. */
export function isNewer(a: string, b: string): boolean {
	const [coreA, preA] = split(a);
	const [coreB, preB] = split(b);
	const core = compare(coreA, coreB);
	if (core !== 0) return core > 0;
	if (preA.length === 0 || preB.length === 0) return preA.length === 0 && preB.length > 0;
	return compare(preA, preB) > 0;
}

function split(version: string): readonly [readonly string[], readonly string[]] {
	const dash = version.indexOf("-");
	return dash < 0 ? [version.split("."), []] : [version.slice(0, dash).split("."), version.slice(dash + 1).split(".")];
}

function compare(a: readonly string[], b: readonly string[]): number {
	for (let at = 0; at < Math.max(a.length, b.length); at++) {
		const [x, y] = [a[at], b[at]];
		if (x === y) continue;
		if (x === undefined) return -1;
		if (y === undefined) return 1;
		const [numberX, numberY] = [/^\d+$/.test(x), /^\d+$/.test(y)];
		if (numberX && numberY) return Number(x) - Number(y);
		if (numberX !== numberY) return numberX ? -1 : 1;
		return x < y ? -1 : 1;
	}
	return 0;
}
