import type { Snapshot } from "./contract.ts";

/** How long a check's answer holds. */
export const CHECK_EVERY_MS = 30 * 60_000;

/** Something with updates of its own: `check` names the outdated, `update` installs them all. */
export type Source = {
	readonly name: string;
	readonly check: () => Promise<readonly string[]>;
	readonly update: () => Promise<void>;
};

type Asked = { readonly source: Source; updates: readonly string[] };

/** One state for every page: checks and updates never overlap, and an update runs on when its page closes. */
export class Updater {
	/** Each source with its last answer. */
	#sources: readonly Asked[];
	#snapshot: Snapshot = { phase: "idle", updates: [], error: null };
	#checkedAt = Number.NEGATIVE_INFINITY;
	#checking: Promise<void> | undefined;
	#updating: Promise<void> | undefined;
	#listeners = new Set<(snapshot: Snapshot) => void>();

	constructor(sources: readonly Source[]) {
		this.#sources = sources.map((source) => ({ source, updates: [] }));
	}

	get snapshot(): Snapshot {
		return this.#snapshot;
	}

	follow(listener: (snapshot: Snapshot) => void): () => void {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}

	/** Checks when the last answer is old. A source that fails (offline) keeps its list and waits for the next turn. */
	refresh(now = Date.now()): Promise<void> {
		if (this.#updating !== undefined) return this.#updating;
		if (this.#checking === undefined && now - this.#checkedAt < CHECK_EVERY_MS) return Promise.resolve();
		this.#checking ??= (async () => {
			this.#set({ phase: "checking" });
			await this.#check(this.#sources);
			this.#checkedAt = now;
			this.#checking = undefined;
			this.#set({ phase: "idle" });
		})();
		return this.#checking;
	}

	/** Installs the updates, those of one source whatever becomes of another's; a second press joins the first. */
	update(): Promise<void> {
		this.#updating ??= (async () => {
			await this.#checking;
			this.#set({ phase: "updating", error: null });
			const outdated = this.#sources.filter((each) => each.updates.length > 0);
			const errors: string[] = [];
			await Promise.all(
				outdated.map(async ({ source }) => {
					try {
						await source.update();
					} catch (error) {
						errors.push(`${source.name}: ${textOf(error)}`);
					}
				}),
			);
			await this.#check(outdated);
			this.#updating = undefined;
			this.#set({ phase: "idle", error: errors.join("\n") || null });
		})();
		return this.#updating;
	}

	async #check(sources: readonly Asked[]): Promise<void> {
		await Promise.all(
			sources.map(async (each) => {
				try {
					each.updates = await each.source.check();
				} catch (error) {
					console.warn(`extension updates: the check of ${each.source.name} failed: ${textOf(error)}`);
				}
			}),
		);
		this.#set({ updates: this.#sources.flatMap((each) => each.updates) });
	}

	#set(change: Partial<Snapshot>): void {
		this.#snapshot = { ...this.#snapshot, ...change };
		for (const listener of this.#listeners) listener(this.#snapshot);
	}
}

function textOf(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
