import assert from "node:assert/strict";
import { it } from "node:test";
import { isNewer, versionIn } from "../version.ts";

it("finds the version in what each CLI prints", () => {
	assert.equal(versionIn("2.1.358 (Claude Code)\n"), "2.1.358");
	assert.equal(versionIn("codex-cli 0.180.0"), "0.180.0");
	assert.equal(versionIn("v0.0.21\n"), "0.0.21");
	assert.equal(versionIn("0.4.0-rc.1"), "0.4.0-rc.1");
	assert.throws(() => versionIn("<html>"), /no version/);
});

it("orders versions as semver does", () => {
	const ordered = ["0.3.0-rc.3", "0.4.0-alpha.3", "0.4.0-rc.2", "0.4.0-rc.10", "0.4.0", "0.4.1-alpha.1", "0.10.0"];
	for (const [at, version] of ordered.entries()) {
		assert.equal(isNewer(version, version), false);
		for (const later of ordered.slice(at + 1)) {
			assert.equal(isNewer(later, version), true, `${later} > ${version}`);
			assert.equal(isNewer(version, later), false, `${version} < ${later}`);
		}
	}
});
