import { arr, method, nul, obj, oneOf, Server, type Static, str, union } from "@earendil-works/pi-roam/v1";
import { extensionUpdates } from "./plugin.ts";

/** What the server knows of the Pi CLI's extensions and the agent CLIs: the outdated ones, and why the last update failed. */
export const Snapshot = obj({
	phase: oneOf("idle", "checking", "updating"),
	updates: arr(str()),
	error: union([nul(), str()]),
});
export type Snapshot = Static<typeof Snapshot>;

/** The Pi CLI's own extensions (`~/.pi/agent`) and this machine's agent CLIs (`agent-clis.ts`), for the Pi's owner only: updating runs newly downloaded code. */
export const PiExtensions = extensionUpdates.remote("pi-extensions", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	state: { snapshot: Snapshot },
	methods: {
		/** Installs every update; answers once it ended, however it ended (`snapshot.error`). */
		update: method(obj({})),
	},
});
