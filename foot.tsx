// The sidebar's foot: the built-in one (Pi Roam 1.10's `coding/rail-foot-view.tsx`) redrawn, with the update button
// after Collapse. A replacement gets the foot's model alone, never the built-in view, so its controls are drawn here.
// Adapted from Pi Roam, copyright (c) 2026 Earendil Inc., MIT (see LICENSE).
import { Sidebar, Stack } from "@earendil-works/elanor-react";
import {
	DockToRightIcon,
	homePath,
	InboxIcon,
	PiMark,
	SettingsIcon,
	useLinkHref,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import type { RailFootModel } from "@earendil-works/pi-roam/v1/web/coding";
import css from "./foot.module.css";
import { FootButton, Tip } from "./foot-button.tsx";
import { FootUsage } from "./foot-usage.ts";
import { messages } from "./messages.ts";
import { UpdateButton } from "./update-button.tsx";

export function Foot({ model }: { readonly model: RailFootModel }) {
	const { t } = useMessages(messages);
	const href = useLinkHref();
	const { frame, settings, inbox, things } = model;
	const compact = frame.kind === "sidebar" && frame.collapsed;
	const side = compact ? "inline-end" : "top";
	const place = frame.kind === "drawer" ? css.drawer : compact ? css.compact : css.sidebar;
	const inboxButton =
		inbox === undefined ? null : (
			<FootButton
				aria-current={inbox.pressed ? "page" : undefined}
				aria-pressed={inbox.pressed}
				data-coding-inbox-entry=""
				label={inbox.label}
				onClick={inbox.toggle}
				side={side}
				tip={inbox.tip}
			>
				<span className={css.glyph}>
					<InboxIcon />
					{inbox.waiting ? <span aria-hidden="true" className={css.dot} data-coding-inbox-badge="" /> : null}
				</span>
			</FootButton>
		);
	const gear =
		settings === undefined ? null : (
			<FootButton
				aria-pressed={settings.pressed}
				data-coding-pi-settings={settings.pressed ? "on" : "off"}
				label={t("settings")}
				onClick={settings.toggle}
				side={side}
			>
				<SettingsIcon />
			</FootButton>
		);
	const mark = (
		<Tip side={side} tip={t("home")}>
			<a aria-label={t("home")} className={css.mark} data-coding-pi-mark="" href={href(homePath([]))}>
				<PiMark size={20} />
			</a>
		</Tip>
	);
	const turn = TURN[things.shown];
	return (
		<Stack
			align="center"
			className={`${css.foot} ${place}`}
			data-coding-rail-foot=""
			direction={compact ? "column" : "row"}
			gap="small"
		>
			{compact ? null : mark}
			{compact ? <UpdateButton side={side} /> : null}
			{compact ? <FootUsage side={side} /> : null}
			{compact ? inboxButton : null}
			{compact ? gear : null}
			{frame.kind === "sidebar" ? (
				<Sidebar.Trigger
					aria-expanded={!compact}
					aria-label={t(compact ? "expandRail" : "collapseRail")}
					// biome-ignore lint/a11y/useValidAriaValues: a disclosure says aria-expanded, not Elanor's toggle state.
					aria-pressed={undefined}
					className={css.collapse}
					data-coding-rail-collapse=""
				>
					<DockToRightIcon aria-hidden="true" />
				</Sidebar.Trigger>
			) : null}
			{compact ? mark : null}
			{compact ? null : <UpdateButton side={side} />}
			{compact ? null : <FootUsage side={side} />}
			{compact ? null : inboxButton}
			{compact ? null : (
				<FootButton
					data-coding-things-switch={things.shown}
					label={t(turn.label)}
					onClick={() => things.show(turn.next)}
					side="top"
				>
					<svg
						aria-hidden="true"
						fill="currentColor"
						focusable="false"
						height={20}
						viewBox="0 -960 960 960"
						width={20}
					>
						<path d={turn.icon} />
					</svg>
				</FootButton>
			)}
			{compact ? null : gear}
		</Stack>
	);
}

/** The things switch: what a press shows next, and the icon of what it shows now (one, two or three layers). */
const TURN = {
	none: {
		next: "content",
		label: "showContent",
		icon: "M480 -216L144 -480L480 -744L816 -480ZM480 -308L698.9 -480L480 -652L261.1 -480Z",
	},
	content: {
		next: "all",
		label: "showAllThings",
		icon: "M480 -312L144 -576L480 -840L816 -576ZM480 -404L698.9 -576L480 -748L261.1 -576ZM480 -120L144 -384L202 -430L480 -211.6L758 -430L816 -384Z",
	},
	all: {
		next: "none",
		label: "hideThings",
		icon: "M480 -394L180 -630L480 -866L780 -630ZM480 -486L663.1 -630L480 -774L296.9 -630ZM480 -244L180 -480L238 -526L480 -335.6L722 -526L780 -480ZM480 -94L180 -330L238 -376L480 -185.6L722 -376L780 -330Z",
	},
} as const;
