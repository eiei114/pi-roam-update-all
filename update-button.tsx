// The update button: there only while something has an update (or was just updated). A press installs all of them: the
// Pi CLI's extensions through this plugin's server, Pi Roam's own plugins through its Plugins object.
import { ControlPlugins, outcomeUnsettled } from "@earendil-works/pi-roam/v1/control";
import {
	CheckIcon,
	DownloadIcon,
	RefreshIcon,
	useAction,
	useHeld,
	useMe,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { PiExtensions } from "./contract.ts";
import css from "./foot.module.css";
import { FootButton, type Side } from "./foot-button.tsx";
import { messages } from "./messages.ts";

const PI = ["snapshot"] as const;
const ROAM = ["sources"] as const;
const DONE_MS = 6_000;

export function UpdateButton({ side }: { readonly side: Side }) {
	const { t } = useMessages(messages);
	const me = useMe();
	// Both objects admit only an owner: nobody else asks.
	const params = me?.kind === "person" && me.owner ? {} : undefined;
	const pi = useHeld(PiExtensions, params, PI);
	const roam = useHeld(ControlPlugins, params, ROAM);
	const action = useAction();
	const [refused, setRefused] = useState<string>();
	const [done, setDone] = useState(false);
	useEffect(() => {
		if (!done) return;
		const timer = setTimeout(() => setDone(false), DONE_MS);
		return () => clearTimeout(timer);
	}, [done]);

	const snapshot = pi.kind === "ready" ? pi.held.data.snapshot : undefined;
	const extensions = snapshot?.updates ?? [];
	const plugins =
		roam.kind === "ready"
			? roam.held.data.sources.rows.filter((row) => row.update?.result.kind === "available").map((row) => row.label)
			: [];
	const names = [...extensions, ...plugins];
	const updating = action.pending || snapshot?.phase === "updating";

	async function update() {
		setRefused(undefined);
		const result = await action.run(async (ctx) => {
			if (extensions.length > 0 && pi.kind === "ready") await pi.held.plain.update({}, ctx);
			if (plugins.length === 0 || roam.kind !== "ready") return undefined;
			const { sources } = await roam.held.plain.update({}, ctx);
			const failed = sources.filter((each) => outcomeUnsettled(each.outcome));
			return (
				failed.map(({ label, outcome }) => `${label}: ${"why" in outcome ? outcome.why : ""}`).join("\n") ||
				undefined
			);
		});
		if (result.kind === "done") {
			setRefused(result.value);
			setDone(true);
		}
	}

	if (updating) {
		return (
			<FootButton aria-busy="true" data-extension-updates="updating" disabled label={t("updating")} side={side}>
				<RefreshIcon className={css.spin} />
			</FootButton>
		);
	}
	if (names.length === 0) {
		return done ? (
			<FootButton data-extension-updates="done" label={t("updated")} onClick={() => setDone(false)} side={side}>
				<CheckIcon />
			</FootButton>
		) : null;
	}
	const error = action.error ?? refused ?? snapshot?.error ?? undefined;
	return (
		<FootButton
			data-extension-updates={error === undefined ? "available" : "failed"}
			label={error === undefined ? t("update", names.length, names.join(", ")) : t("failed", error)}
			onClick={() => void update()}
			semantic={error === undefined ? "neutral" : "negative"}
			side={side}
		>
			<span className={css.glyph}>
				<DownloadIcon />
				<span aria-hidden="true" className={`${css.dot} ${css.updateDot}`} />
			</span>
		</FootButton>
	);
}
