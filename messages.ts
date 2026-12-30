import { extensionUpdates } from "./plugin.ts";

// The first seven are the built-in foot's own words, which it does not export.
export const messages = extensionUpdates.messages({
	en: {
		home: "Home",
		settings: "Settings",
		collapseRail: "Collapse sidebar",
		expandRail: "Expand sidebar",
		showContent: "Show content",
		showAllThings: "Show all things",
		hideThings: "Hide things",
		update: (count: number, names: string) => `Update (${count}): ${names}`,
		updating: "Updating…",
		updated: "Updated. What is running now takes it at its next start.",
		failed: (why: string) => `Update failed (press to retry): ${why}`,
	},
	ja: {
		home: "ホーム",
		settings: "設定",
		collapseRail: "サイドバーを折りたたむ",
		expandRail: "サイドバーを展開",
		showContent: "コンテンツを表示",
		showAllThings: "すべてのアイテムを表示",
		hideThings: "アイテムを非表示",
		update: (count: number, names: string) => `更新（${count}件）: ${names}`,
		updating: "更新中…",
		updated: "更新しました。起動中のものには次回の起動から反映されます。",
		failed: (why: string) => `更新に失敗しました（押すと再試行）: ${why}`,
	},
});
