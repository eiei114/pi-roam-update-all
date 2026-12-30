import { writeFile } from "node:fs/promises";

export type FakePi = {
	readonly updates: readonly string[];
	/** What the update complains of; without it, it installs them all. */
	readonly fails?: string;
};

/** Sets what the stand-in `pi` of `foot.server.ts` answers from now on. */
export async function setPi(state: FakePi): Promise<void> {
	await writeFile(process.env.FAKE_PI_STATE!, JSON.stringify(state));
}
