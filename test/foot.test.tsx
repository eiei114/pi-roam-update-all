// roam-test: server test/foot.server.ts
// The foot in a page of a real browser, over this plugin's own server part and a stand-in `pi`.
import assert from "node:assert/strict";
import { it } from "node:test";
import { type ComponentPage, componentPage } from "@earendil-works/pi-roam/v1/testing/component";
import { type RailFootModel, RailFootView } from "@earendil-works/pi-roam/v1/web/coding";
import { PiExtensions } from "../contract.ts";
import { type FakePi, setPi } from "./foot.node.ts";

const SLOW = { timeout: 15_000 };

async function open(as: "owner" | "editor", pi: FakePi): Promise<{ page: ComponentPage; pressed: string[] }> {
	const page = await componentPage({ as });
	await setPi(pi);
	const pressed: string[] = [];
	const model: RailFootModel = {
		frame: { kind: "drawer", close: () => {} },
		settings: { pressed: false, toggle: () => pressed.push("settings") },
		inbox: { pressed: false, toggle: () => pressed.push("inbox"), label: "Inbox, 1", tip: "Inbox", waiting: true },
		things: { shown: "none", show: (next) => pressed.push(next) },
	};
	page.render(<RailFootView model={model} />);
	await page.screen.findByRole("button", { name: "Settings" });
	return { page, pressed };
}

const button = () => document.querySelector<HTMLButtonElement>("[data-extension-updates]");
const updateCalls = (page: ComponentPage) =>
	page.calls.log.filter((call) => call.contract === PiExtensions.name && call.method === "update").length;

it("keeps the built-in controls, and shows no update button without updates", async () => {
	const { page, pressed } = await open("owner", { updates: [] });
	await page.user.click(page.screen.getByRole("button", { name: "Settings" }));
	await page.user.click(page.screen.getByRole("button", { name: "Inbox, 1" }));
	await page.user.click(page.screen.getByRole("button", { name: "Show content" }));
	assert.deepEqual(pressed, ["settings", "inbox", "content"]);
	assert.ok(page.screen.getByRole("link", { name: "Home" }));
	await page.loaded();
	assert.equal(button(), null);
});

it("updates on a press, spins meanwhile, then says it is done", async () => {
	const { page } = await open("owner", { updates: ["pi-a", "pi-b"] });
	await page.user.click(await page.screen.findByRole("button", { name: "Update (2): pi-a, pi-b" }, SLOW));
	await page.screen.findByRole("button", { name: "Updating…" }, SLOW);
	await page.screen.findByRole("button", { name: /^Updated\./ }, SLOW);
	assert.equal(updateCalls(page), 1);
});

it("keeps the button and says why after a failure", async () => {
	const { page } = await open("owner", { updates: ["pi-a"], fails: "npm failed" });
	await page.user.click(await page.screen.findByRole("button", { name: "Update (1): pi-a" }, SLOW));
	await page.screen.findByRole("button", { name: "Update failed (press to retry): Pi: npm failed" }, SLOW);
});

it("shows nobody but the owner the button", async () => {
	const { page } = await open("editor", { updates: ["pi-a"] });
	await page.loaded();
	assert.equal(button(), null);
	const asked = page.frames.holds().filter((hold) => hold.contract === PiExtensions.name);
	assert.deepEqual(asked, []);
});
