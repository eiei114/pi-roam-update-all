import { plugin } from "@earendil-works/pi-roam/v1/web";
import type { Side } from "./foot-button.tsx";

/**
 * The usage icon of the plugin Runtime Tabs, named here again: the page binds a token by its name, and that plugin is no
 * npm package to depend on. It draws nothing without that plugin.
 */
export const FootUsage = plugin("eiei114.runtimetabs").component<{ readonly side: Side }>("foot-usage");
