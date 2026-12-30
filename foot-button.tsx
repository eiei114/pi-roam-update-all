import { IconButton, type IconButtonProps, Tooltip } from "@earendil-works/elanor-react";
import type { ReactElement, ReactNode } from "react";

export type Side = "top" | "inline-end";

/** An icon button of the foot, its name in a tooltip (`tip` where the two differ). */
export function FootButton({
	label,
	tip = label,
	side,
	children,
	...props
}: Omit<IconButtonProps, "children" | "density"> & {
	readonly label: string;
	readonly tip?: string;
	readonly side: Side;
	readonly children: ReactNode;
}) {
	return (
		<Tip side={side} tip={tip}>
			<IconButton aria-label={label} density="compact" {...props}>
				{children}
			</IconButton>
		</Tip>
	);
}

/** `children` with a tooltip, placed inside the window. */
export function Tip({
	side,
	tip,
	children,
}: {
	readonly side: Side;
	readonly tip: string;
	readonly children: ReactElement;
}) {
	return (
		<Tooltip.Root>
			<Tooltip.Trigger render={children} />
			<Tooltip.Portal>
				<Tooltip.Positioner side={side}>
					<Tooltip.Popup data-coding-tip="">{tip}</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	);
}
