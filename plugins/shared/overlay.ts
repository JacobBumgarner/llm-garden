/**
 * Open a component as an overlay and own everything around it: the rounded
 * frame with a painted title, mouse coordinates shifted into the frame, the
 * outside-click policy, hide and show around dialogs, the refresh timer, the
 * image shield that keeps inline images from drawing over the frame, and, for
 * overlays that ask for it, holding keyboard focus against dialogs in pi's editor slot.
 * A panel draws only its text area and sees coordinates relative to it.
 */

import type { ExtensionUIContext, Theme } from "@earendil-works/pi-coding-agent";
import { type Component, type OverlayHandle, type OverlayOptions, truncateToWidth, type TUI, type TuiMouseEvent, type TuiMouseEventResult, visibleWidth } from "@earendil-works/pi-tui";
import { shieldImages } from "./image-shield.ts";
import { watchOutsideClicks } from "./outside-click.ts";

/** Columns the frame takes from the width: a border and a space on each side. */
const FRAME_COLUMNS = 4;
/** Columns left of the text area: the border and one space. */
const FRAME_LEFT = 2;
/** Rows above the text area: the top edge. */
const FRAME_TOP = 1;

/** What a panel can do to the overlay that holds it. */
export interface OverlayHost {
	close(): void;
	hide(): void;
	/** Show the overlay again and give it focus. */
	show(): void;
	isHidden(): boolean;
	/** True while the overlay has keyboard focus. */
	isFocused(): boolean;
	/** Hide the overlay while `dialog` runs, then show it with focus. */
	suspend<R>(dialog: () => Promise<R>): Promise<R>;
	requestRender(): void;
}

/** What a panel offers beyond `Component`: focus, mouse input, and cleanup. */
export type Panel = Component & {
	dispose?(): void;
	focused?: boolean;
	handleMouse?(event: TuiMouseEvent): TuiMouseEventResult | undefined;
};

export interface OverlaySpec {
	options: OverlayOptions;
	/** The top edge's text, painted by the caller. Read on every render. */
	title: () => string;
	/** What a left press outside the overlay does: close it, hide it, or nothing. */
	outsideClick: "close" | "hide" | "none";
	/** Redraw every this many milliseconds, for panels that show live durations. */
	refreshMs?: number;
	/**
	 * Hold keyboard focus while shown. A component in pi's base layout that takes focus, such as an
	 * `ask` form opening in the editor slot, gives it straight back, and a left press inside the
	 * overlay focuses it. Hiding the overlay hands focus to the base component it last came from,
	 * when that is still on screen. Another overlay opened on top keeps the focus it takes.
	 */
	keepFocus?: boolean;
	/** Start watching for outside presses. Defaults to `watchOutsideClicks`. */
	watch?: typeof watchOutsideClicks;
	/** Build the panel. It draws inside the frame, so it gets the inner width. */
	build(host: OverlayHost, tui: TUI, theme: Theme): Panel;
}

/** Draw `inner` lines inside a rounded box. The title keeps the paint the caller gave it, and `border` paints the edges. */
export function boxLines(inner: string[], width: number, frame: { title: string; border: (text: string) => string }): string[] {
	const { border } = frame;
	const text = Math.max(width - FRAME_COLUMNS, 1);
	const title = truncateToWidth(frame.title, Math.max(width - 3, 0), "");
	const fill = Math.max(width - 3 - visibleWidth(title), 0);
	const top = border("╭─") + title + border("─".repeat(fill) + "╮");
	const rows = inner.map((line) => `${border("│")} ${truncateToWidth(line, text, "…", true)} ${border("│")}`);
	return [top, ...rows, border(`╰${"─".repeat(Math.max(width - 2, 0))}╯`)];
}

/** What `Framed` does about focus beyond passing it to the panel. */
interface FocusHooks {
	/** Called a microtask after the overlay loses focus, unless it was disposed by then. */
	onBlur?: () => void;
	/** Ask pi to focus the overlay on a left press inside it. */
	focusOnPress: boolean;
}

/** The component the overlay shows: a panel inside a frame. */
class Framed implements Component {
	private width = 0;
	private height = 0;
	private captured = false;
	private disposed = false;
	private readonly refresh?: ReturnType<typeof setInterval>;
	private readonly unshield: () => void;
	private readonly panel: Panel;
	private readonly spec: OverlaySpec;
	private readonly theme: Theme;
	private readonly hooks: FocusHooks;

	constructor(panel: Panel, spec: OverlaySpec, theme: Theme, tui: TUI, hooks: FocusHooks) {
		this.panel = panel;
		this.spec = spec;
		this.theme = theme;
		this.hooks = hooks;
		this.unshield = shieldImages(tui);
		if (spec.refreshMs) {
			this.refresh = setInterval(() => tui.requestRender(), spec.refreshMs);
			this.refresh.unref?.();
		}
	}

	get focused(): boolean {
		return this.panel.focused ?? false;
	}

	/** pi sets this inside its focus change, so the blur hook waits a microtask to see where focus went. */
	set focused(value: boolean) {
		if ("focused" in this.panel) this.panel.focused = value;
		const onBlur = this.hooks.onBlur;
		if (!value && onBlur) queueMicrotask(() => this.disposed || onBlur());
	}

	render(width: number): string[] {
		const lines = boxLines(this.panel.render(Math.max(width - FRAME_COLUMNS, 1)), width, {
			title: this.spec.title(),
			border: (text) => this.theme.fg("border", text),
		});
		this.width = width;
		this.height = lines.length;
		return lines;
	}

	handleInput(data: string): void {
		this.panel.handleInput?.(data);
	}

	/** Shift the event into the text area. A press on the frame is swallowed, except while a drag that began inside holds the mouse. */
	handleMouse(event: TuiMouseEvent): TuiMouseEventResult | undefined {
		const focus = this.hooks.focusOnPress && event.type === "press" && event.button === "left";
		const onBorder = event.x === 0 || event.x === this.width - 1 || event.y === 0 || event.y === this.height - 1;
		if (onBorder && !this.captured) return focus ? { handled: true, focus } : { handled: true };
		const result = this.panel.handleMouse?.({ ...event, x: event.x - FRAME_LEFT, y: event.y - FRAME_TOP });
		this.captured = result?.capture === true;
		return focus ? { ...result, handled: true, focus } : result;
	}

	invalidate(): void {
		this.panel.invalidate();
	}

	dispose(): void {
		this.disposed = true;
		if (this.refresh) clearInterval(this.refresh);
		this.unshield();
		this.panel.dispose?.();
	}
}

/** The focused component, read through pi-tui's renderer. `getFocusedComponent` is public there but missing from the `TUI` interface. */
function focusedIn(tui: TUI): Component | undefined {
	return (tui as Partial<{ getFocusedComponent(): Component | null }>).getFocusedComponent?.() ?? undefined;
}

/** True when `target` is one of `nodes` or nested under one through `children`. Overlays are not in the tree, so this tells base components from overlays. Searches last children first, since the editor slot sits below the transcript. */
function contains(nodes: readonly Component[], target: Component): boolean {
	for (let i = nodes.length - 1; i >= 0; i--) {
		const node = nodes[i]!;
		if (node === target) return true;
		const children = (node as { children?: unknown }).children;
		if (Array.isArray(children) && contains(children as Component[], target)) return true;
	}
	return false;
}

/** The focused component when it is mounted in pi's base layout, such as the editor or a dialog in its slot. */
function baseFocus(tui: TUI | undefined): Component | undefined {
	const focused = tui && focusedIn(tui);
	return focused && contains(tui.children, focused) ? focused : undefined;
}

/** Open `spec` as an overlay and resolve with the value it closes with. The outside-click watch stops when the overlay closes. */
export async function openOverlay<T = void>(ui: Pick<ExtensionUIContext, "custom">, spec: OverlaySpec): Promise<T> {
	let handle: OverlayHandle | undefined;
	let tuiRef: TUI | undefined;
	let finish: ((result: T) => void) | undefined;
	let unwatch: (() => void) | undefined;
	/** Under `keepFocus`, the base component focus last came from, so hiding can hand it back. */
	let yielded: Component | undefined;
	const remember = () => {
		const base = spec.keepFocus ? baseFocus(tuiRef) : undefined;
		if (base) yielded = base;
	};
	/** Take focus back when a base component took it while the overlay is shown. */
	const reclaim = () => {
		if (!handle || handle.isHidden() || handle.isFocused()) return;
		const base = baseFocus(tuiRef);
		if (!base) return;
		yielded = base;
		handle.focus();
	};
	/** pi sends focus to whatever had it when the overlay opened, which is stale once a dialog replaced the editor. Send it to the remembered base component instead, unless another overlay is showing. */
	const handBack = () => {
		if (!tuiRef || !yielded || tuiRef.hasOverlay() || !contains(tuiRef.children, yielded)) return;
		tuiRef.setFocus(yielded);
	};
	const host: OverlayHost = {
		close: () => finish?.(undefined as T),
		hide: () => {
			const handBackAfter = spec.keepFocus && (handle?.isFocused() ?? false);
			handle?.setHidden(true);
			if (handBackAfter) handBack();
		},
		show: () => {
			remember();
			handle?.setHidden(false);
			handle?.focus();
		},
		isHidden: () => handle?.isHidden() ?? false,
		isFocused: () => handle?.isFocused() ?? false,
		suspend: async (dialog) => {
			host.hide();
			try {
				return await dialog();
			} finally {
				host.show();
			}
		},
		requestRender: () => tuiRef?.requestRender(),
	};
	try {
		return await ui.custom<T>(
			(tui, theme, _keybindings, done) => {
				tuiRef = tui;
				finish = done;
				remember();
				const hooks = { onBlur: spec.keepFocus ? reclaim : undefined, focusOnPress: spec.keepFocus === true };
				return new Framed(spec.build(host, tui, theme), spec, theme, tui, hooks);
			},
			{
				overlay: true,
				overlayOptions: spec.options,
				onHandle: (value) => {
					handle = value;
					if (spec.outsideClick === "none") return;
					const onOutside = spec.outsideClick === "close" ? host.close : host.hide;
					unwatch = (spec.watch ?? watchOutsideClicks)(() => value.getBounds(), onOutside);
				},
			},
		);
	} finally {
		unwatch?.();
		unwatch = undefined;
		handle = undefined;
		finish = undefined;
		tuiRef = undefined;
		yielded = undefined;
	}
}

/** Holds at most one open overlay for a plugin. */
export class OverlaySlot {
	private host: OverlayHost | undefined;
	private opening = false;

	/** The open overlay's host, if one is open. */
	get active(): OverlayHost | undefined {
		return this.host;
	}

	/** Open `spec` unless one is open. Resolves when the overlay closes, and the slot is clear by then. */
	async open(ui: Pick<ExtensionUIContext, "custom">, spec: OverlaySpec): Promise<void> {
		if (this.host || this.opening) return;
		this.opening = true;
		try {
			await openOverlay(ui, {
				...spec,
				build: (host, tui, theme) => {
					this.host = host;
					return spec.build(host, tui, theme);
				},
			});
		} finally {
			this.host = undefined;
			this.opening = false;
		}
	}

	close(): void {
		this.host?.close();
	}
}
