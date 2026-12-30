import { defineFacet } from "@earendil-works/pi-roam/v1";
import { admitOwner } from "@earendil-works/pi-roam/v1/server";
import { AGENT_CLIS } from "./agent-clis.ts";
import { PiExtensions, type Snapshot } from "./contract.ts";
import { checkPi, updatePi } from "./pi-cli.ts";
import { CHECK_EVERY_MS, Updater } from "./updater.ts";

const updater = new Updater([{ name: "Pi", check: checkPi, update: updatePi }, ...AGENT_CLIS]);

export default defineFacet((host) => {
	host.serve(
		PiExtensions,
		(_params, _principal, _admitted, self) => {
			const now = self.writable<Snapshot>(updater.snapshot);
			// Checked only while a page shows the sidebar.
			self.onLive(async (ctx) => {
				now.set(updater.snapshot);
				const unfollow = updater.follow((next) => now.set(next));
				void updater.refresh();
				const timer = setInterval(() => void updater.refresh(), CHECK_EVERY_MS);
				timer.unref();
				ctx.abortSignal?.addEventListener("abort", () => {
					clearInterval(timer);
					unfollow();
				});
			});
			return {
				snapshot: self.derive([now], ([value]) => value),
				update: async () => {
					await updater.update();
					return null;
				},
			};
		},
		{ admit: admitOwner },
	);
});
