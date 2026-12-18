import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ActionEntry } from "../extensions/log.ts";
import {
	ActionsPanel,
	bodyLayout,
	bodyLines,
	entryLines,
	groupHeader,
	type PanelStyle,
	panelRows,
	type PanelTarget,
	wrapRow,
} from "../extensions/panel.ts";

/** Plain styling so assertions can read the text. */
const style: PanelStyle = {
	fg: (_color, text) => text,
	bg: (_color, text) => text,
	bold: (text) => text,
	inverse: (text) => `[${text}]`,
};

function entry(overrides: Partial<ActionEntry> & Pick<ActionEntry, "id" | "name">): ActionEntry {
	return { group: 1, step: 1, args: {}, tail: [], ...overrides };
}

describe("entryLines", () => {
	it("draws a running call with a hollow glyph and its elapsed time", () => {
		const lines = entryLines(entry({ id: "a", name: "bash", args: { command: "ls" }, startedAt: 0 }), style, 3000);
		assert.deepEqual(lines, ["○ … $ ls · 3s"]);
	});

	it("draws a finished call with the recorded duration and the tail", () => {
		const done = entry({
			id: "a",
			name: "read",
			args: { path: "f.ts" },
			result: { text: "", details: undefined, isError: false },
			durationMs: 2000,
			tail: ["x", "y"],
		});
		assert.deepEqual(entryLines(done, style), ["● read f.ts · 2s", "  │ x", "  │ y"]);
	});

	it("draws long summaries at full length without a width, the error marker after them", () => {
		const failed = entry({
			id: "a",
			name: "bash",
			args: { command: "a-very-long-command-that-does-not-fit" },
			result: { text: "", details: undefined, isError: true },
		});
		assert.deepEqual(entryLines(failed, style), ["● $ a-very-long-command-that-does-not-fit error"]);
	});

	it("indents nested calls", () => {
		const nested = entry({ id: "a/1", name: "read", args: { path: "f" }, parentId: "a" });
		assert.deepEqual(entryLines(nested, style), ["  ○ … read f"]);
	});

	it("draws a thinking note as its first line and a text note as its first lines, each counting the rest", () => {
		const done = { text: "", details: undefined, isError: false };
		const thinking = entry({ id: "n1", name: "thinking", note: "thinking", args: { text: "first\n\nsecond\nthird" }, parentId: "a", result: done });
		assert.deepEqual(entryLines(thinking, style), ["  ▸ first", "    … 2 more lines"]);
		const text = entry({ id: "n2", name: "text", note: "text", args: { text: "one\ntwo" }, parentId: "a", result: done });
		assert.deepEqual(entryLines(text, style), ["  “ one", "    two"]);
		const long = entry({ id: "n3", name: "text", note: "text", args: { text: Array.from({ length: 7 }, (_, i) => `l${i}`).join("\n") }, result: done });
		assert.deepEqual(entryLines(long, style), ["“ l0", "  l1", "  l2", "  l3", "  l4", "  … 2 more lines"]);
	});

	it("breaks a chained bash command one step per line, continuation under the command", () => {
		const done = entry({
			id: "a",
			name: "bash",
			args: { command: "cd x && make | tee log" },
			result: { text: "", details: undefined, isError: true },
			durationMs: 3000,
			tail: ["ok"],
		});
		assert.deepEqual(entryLines(done, style), ["● $ cd x error · 3s", "    && make", "    | tee log", "  │ ok"]);
	});

	// The pi-tui stub wraps per character, so these use unbroken tokens where word and character wrapping agree.
	it("wraps summary and tail rows to the width with a hanging indent", () => {
		const done = entry({
			id: "a",
			name: "read",
			args: { path: "/" + "p".repeat(30) },
			result: { text: "", details: undefined, isError: false },
			tail: ["t".repeat(20)],
		});
		assert.deepEqual(entryLines(done, style, 0, 20), [
			"● read /" + "p".repeat(12),
			"  " + "p".repeat(18),
			"  │ " + "t".repeat(16),
			"    " + "t".repeat(4),
		]);
	});
});

describe("wrapRow", () => {
	it("returns one row when the text fits or no width is given", () => {
		assert.deepEqual(wrapRow("> ", "short", 10), ["> short"]);
		assert.deepEqual(wrapRow("> ", "x".repeat(30), undefined), ["> " + "x".repeat(30)]);
	});

	it("hangs later rows under the text, not the prefix", () => {
		assert.deepEqual(wrapRow("● ", "a".repeat(25), 12), ["● " + "a".repeat(10), "  " + "a".repeat(10), "  " + "a".repeat(5)]);
	});

	it("clips instead of wrapping when the prefix leaves under ten columns", () => {
		assert.deepEqual(wrapRow(" ".repeat(8), "aaaa bbbb cccc", 16), [" ".repeat(8) + "aaaa bbbb cccc"]);
	});
});

describe("groupHeader", () => {
	it("pads the label to the given width in the user message colors", () => {
		const styled: PanelStyle = { ...style, bg: (color, text) => `<${color}>${text}</>`, fg: (color, text) => `{${color}:${text}}` };
		assert.equal(groupHeader("fix tests", 20, styled), "<userMessageBg> {userMessageText:fix tests}          </>");
		assert.equal(groupHeader("", 6, style), "      ");
	});
	it("clips a label that does not fit", () => {
		const header = groupHeader("a label far too long for the line", 16, style);
		assert.equal([...header].length, 16);
		assert.ok(header.includes("…"), header);
	});
});

describe("bodyLines", () => {
	it("opens each group with its header, a blank line before all but the first", () => {
		const labels: Record<number, string> = { 1: "first ask", 2: "second ask" };
		const lines = bodyLines(
			[1, 2],
			[entry({ id: "a", name: "read", group: 1 }), entry({ id: "b", name: "read", group: 1 }), entry({ id: "c", name: "read", group: 2 })],
			20,
			style,
			(group) => labels[group] ?? "",
		);
		assert.deepEqual(lines, [" first ask          ", "○ … read", "○ … read", "", " second ask         ", "○ … read"]);
	});

	it("draws nested entries after their parent, ahead of later top-level calls", () => {
		const lines = bodyLines(
			[1],
			[
				entry({ id: "s", name: "subagent", args: { action: "start", agent: "scout", label: "Look" } }),
				entry({ id: "b", name: "bash", args: { command: "ls" } }),
				entry({ id: "s:1", name: "read", args: { path: "f" }, parentId: "s" }),
				entry({ id: "o", name: "read", args: { path: "orphan" }, parentId: "gone" }),
			],
			40,
			style,
		);
		assert.deepEqual(lines, [" ".repeat(40), "○ … subagent scout · Look", "  ○ … read f", "○ … $ ls", "  ○ … read orphan"]);
	});

	it("lists a turn without calls under its header, and groups unlisted entries on their own", () => {
		const labels: Record<number, string> = { 1: "just chatting", 2: "do a thing" };
		const lines = bodyLines([1, 2], [entry({ id: "a", name: "read", group: 2 }), entry({ id: "z", name: "read", group: 3 })], 20, style, (g) => labels[g] ?? "");
		assert.deepEqual(lines, [" just chatting      ", "(no actions)", "", " do a thing         ", "○ … read", "", "                    ", "○ … read"]);
	});
});

describe("ActionsPanel", () => {
	const theme = { ...style, bg: (_c: unknown, t: string) => t } as unknown as ConstructorParameters<typeof ActionsPanel>[0]["theme"];

	function panel(entries: ActionEntry[], rows: number, target?: PanelTarget) {
		let closed = false;
		let renders = 0;
		const written: string[] = [];
		const component = new ActionsPanel({
			entries: () => entries,
			target,
			rows: () => rows,
			requestRender: () => renders++,
			theme,
			terminal: { write: (data: string) => written.push(data) },
			done: () => {
				closed = true;
			},
		});
		return { component, isClosed: () => closed, renders: () => renders, written };
	}

	function mouse(type: "press" | "drag" | "release" | "click" | "wheel", x: number, y: number, extra: Record<string, unknown> = {}) {
		return { type, button: "left" as const, x, y, screenX: x, screenY: y, width: 0, height: 0, shift: false, alt: false, ctrl: false, ...extra };
	}

	it("fills the terminal height inside the frame with a view that follows the end", () => {
		const entries = Array.from({ length: 6 }, (_, i) => entry({ id: `${i}`, name: "read", args: { path: `f${i}` } }));
		const { component } = panel(entries, 6);
		const lines = component.render(28);
		component.dispose();
		assert.equal(lines.length, 4);
		assert.ok(lines[0]!.includes("read f4"), lines[0]);
		assert.ok(lines[1]!.includes("read f5"), lines[1]);
		assert.equal(lines[2]!.trim(), "", lines[2]);
		assert.ok(lines[3]!.includes("↑↓ scroll"), lines[3]);
		assert.ok(lines.every((line) => !/[╭╮╰╯]/.test(line)));
	});

	it("titles the frame with the entry count and the running ones", () => {
		const { component } = panel([entry({ id: "a", name: "read", result: { content: [] } as never }), entry({ id: "b", name: "read" })], 6);
		const title = component.heading();
		component.dispose();
		assert.match(title, /^ actions /);
		assert.match(title, /2 · 1 running $/);
	});

	it("scrolls up and stops following, then End pins again", () => {
		const entries = Array.from({ length: 6 }, (_, i) => entry({ id: `${i}`, name: "read", args: { path: `f${i}` } }));
		const { component } = panel(entries, 6);
		component.render(28);
		component.handleInput("up");
		assert.ok(component.render(28)[0]!.includes("read f3"));
		component.handleInput("end");
		assert.ok(component.render(28)[0]!.includes("read f4"));
		component.dispose();
	});

	it("opens an earlier step at its first line and stays there as calls arrive", () => {
		const entries = [
			...Array.from({ length: 4 }, (_, i) => entry({ id: `a${i}`, name: "read", step: 1, args: { path: `a${i}` } })),
			...Array.from({ length: 4 }, (_, i) => entry({ id: `b${i}`, name: "read", step: 2, args: { path: `b${i}` } })),
		];
		const { component } = panel(entries, 6, { step: 1 });
		assert.ok(component.render(28)[0]!.includes("read a0"));
		entries.push(entry({ id: "b4", name: "read", step: 2, args: { path: "b4" } }));
		assert.ok(component.render(28)[0]!.includes("read a0"));
		component.dispose();
	});

	it("opens an earlier turn at its header", () => {
		const entries = [
			...Array.from({ length: 4 }, (_, i) => entry({ id: `a${i}`, name: "read", group: 1, step: 1, args: { path: `a${i}` } })),
			entry({ id: "b", name: "read", group: 2, step: 2, args: { path: "b" } }),
		];
		const { component } = panel(entries, 6, { group: 1 });
		const lines = component.render(28);
		component.dispose();
		assert.ok(lines[1]!.includes("read a0"), lines.join("\n"));
	});

	it("opens the latest step or turn following the end, and keeps following", () => {
		for (const target of [{ step: 2 }, { group: 1 }] satisfies PanelTarget[]) {
			const entries = [
				entry({ id: "a", name: "read", step: 1, args: { path: "a" } }),
				...Array.from({ length: 4 }, (_, i) => entry({ id: `b${i}`, name: "read", step: 2, args: { path: `b${i}` } })),
			];
			const { component } = panel(entries, 6, target);
			const first = component.render(28);
			assert.ok(first[1]!.includes("read b3"), `${JSON.stringify(target)}: ${first.join("\n")}`);
			entries.push(entry({ id: "b4", name: "read", step: 2, args: { path: "b4" } }));
			const later = component.render(28);
			assert.ok(later[1]!.includes("read b4"), `${JSON.stringify(target)}: ${later.join("\n")}`);
			component.dispose();
		}
	});

	it("ignores g and G", () => {
		const entries = Array.from({ length: 6 }, (_, i) => entry({ id: `${i}`, name: "read", args: { path: `f${i}` } }));
		const { component } = panel(entries, 6);
		component.render(28);
		component.handleInput("up");
		component.handleInput("g");
		assert.ok(component.render(28)[0]!.includes("read f3"), "g does not jump to the top");
		component.handleInput("G");
		assert.ok(component.render(28)[0]!.includes("read f3"), "G does not jump to the end");
		component.dispose();
	});

	it("wraps a long command across rows instead of clipping it", () => {
		const entries = [entry({ id: "a", name: "bash", args: { command: "echo " + "x".repeat(60) } })];
		const { component } = panel(entries, 8);
		const lines = component.render(36);
		component.dispose();
		assert.ok(lines[1]!.includes("$ echo"), lines[1]);
		assert.ok(lines[2]!.startsWith("  x"), lines[2]);
		assert.ok(lines[3]!.startsWith("  x"), lines[3]);
		const shown = lines.slice(1, 4).join("").match(/x/g)!.length;
		assert.equal(shown, 60);
	});

	it("selects by drag inside the body, highlights it, and copies on release", () => {
		const entries = [entry({ id: "a", name: "read", args: { path: "first" } }), entry({ id: "b", name: "read", args: { path: "second" } })];
		const { component, written } = panel(entries, 7);
		component.render(40);
		assert.deepEqual(component.handleMouse(mouse("press", 0, 1)), { capture: true, handled: true, render: true });
		component.handleMouse(mouse("drag", 7, 2));
		const lines = component.render(40);
		assert.ok(lines[1]!.includes("[○ … read first"), lines[1]);
		assert.ok(lines[2]!.includes("[○ … read"), lines[2]);
		component.handleMouse(mouse("release", 7, 2));
		component.dispose();
		assert.equal(written.length, 1);
		const payload = written[0]!.match(/52;c;([^\x07]+)/)![1]!;
		assert.equal(Buffer.from(payload, "base64").toString("utf8"), "○ … read first\n○ … read");
	});

	it("keeps scrolling and selecting while a drag is held below the body", async () => {
		const entries = Array.from({ length: 30 }, (_, i) => entry({ id: `${i}`, name: "read", args: { path: `f${i}` } }));
		const { component, written } = panel(entries, 8);
		component.render(40);
		component.handleInput("home");
		const first = component.render(40);
		assert.ok(first.join("\n").includes("read f0"), first.join("\n"));
		component.handleMouse(mouse("press", 0, 0));
		component.handleMouse(mouse("drag", 7, 100));
		await new Promise((r) => setTimeout(r, 260));
		const moved = component.render(40);
		assert.ok(!moved.join("\n").includes("read f0"), "the viewport moved");
		component.handleMouse(mouse("release", 7, 100));
		component.dispose();
		const payload = written[0]!.match(/52;c;([^\x07]+)/)![1]!;
		const copied = Buffer.from(payload, "base64").toString("utf8");
		const reach = Math.max(...[...copied.matchAll(/read f(\d+)/g)].map((m) => Number(m[1])));
		assert.ok(reach > 4, `the selection grew past the first page, reached f${reach}`);
	});

	it("copies a word on double click", () => {
		const { component, written } = panel([entry({ id: "a", name: "read", args: { path: "f.ts" } })], 6);
		component.render(40);
		component.handleMouse(mouse("click", 5, 1, { clickCount: 2 }));
		component.dispose();
		const payload = written[0]!.match(/52;c;([^\x07]+)/)![1]!;
		assert.equal(Buffer.from(payload, "base64").toString("utf8"), "read");
	});

	it("copies a whole line on triple click", () => {
		const { component, written } = panel([entry({ id: "a", name: "read", args: { path: "f.ts" } })], 6);
		component.render(40);
		component.handleMouse(mouse("click", 3, 1, { clickCount: 3 }));
		const lines = component.render(40);
		component.dispose();
		assert.ok(lines[1]!.includes("[○ … read f.ts"), lines[1]);
		const payload = written[0]!.match(/52;c;([^\x07]+)/)![1]!;
		assert.equal(Buffer.from(payload, "base64").toString("utf8"), "○ … read f.ts");
	});

	it("scrolls with the wheel", () => {
		const entries = Array.from({ length: 6 }, (_, i) => entry({ id: `${i}`, name: "read", args: { path: `f${i}` } }));
		const { component } = panel(entries, 6);
		component.render(40);
		component.handleMouse(mouse("wheel", 5, 2, { wheelDelta: -1 }));
		const lines = component.render(40);
		component.dispose();
		assert.ok(lines[0]!.includes("read f3"), lines[0]);
	});

	it("takes its share of the terminal height, floored", () => {
		assert.equal(panelRows(40), 32);
		assert.equal(panelRows(6), 6);
		assert.equal(panelRows(9), 8);
	});

	it("refuses a press outside the text area but swallows it", () => {
		const { component } = panel([entry({ id: "a", name: "read" })], 6);
		component.render(40);
		assert.deepEqual(component.handleMouse(mouse("press", -1, -1)), { capture: false, handled: true, render: true });
		component.dispose();
	});

	it("closes on escape, q, and space", () => {
		for (const key of ["escape", "q", "space"]) {
			const { component, isClosed } = panel([], 5);
			component.handleInput(key);
			component.dispose();
			assert.equal(isClosed(), true, key);
		}
	});
});

describe("bodyLayout", () => {
	it("rules between steps and records where each step and group begins", () => {
		const layout = bodyLayout(
			[1],
			[
				entry({ id: "a", name: "read", group: 1, step: 1 }),
				entry({ id: "a/1", name: "read", group: 1, step: 1, parentId: "a" }),
				entry({ id: "b", name: "read", group: 1, step: 2 }),
				entry({ id: "c", name: "read", group: 2, step: 3 }),
			],
			20,
			style,
		);
		assert.deepEqual(layout.lines, [
			"                    ",
			"○ … read",
			"  ○ … read",
			"┈┈┈┈┈┈┈┈",
			"○ … read",
			"",
			"                    ",
			"○ … read",
		]);
		assert.deepEqual([...layout.stepAt], [[1, 1], [2, 4], [3, 7]]);
		assert.deepEqual([...layout.groupAt], [[1, 0], [2, 6]]);
	});
});
