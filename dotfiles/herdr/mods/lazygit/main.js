// lazygit per folder, kept running in the background and shown in the focused pane
// on demand. The folder is the focused pane's cwd, so tabs in different folders of one
// space each get their own lazygit. cmd-shift-l (mod.open:lazygit) toggles: show it in place of the pane's
// own terminal, or put the pane back. `q` in lazygit ends it; the next toggle starts
// a fresh one. Its terminal carries no herdr labels, so it never becomes a tab.
// While a fresh lazygit starts, the overlay (a centered frameless window) shows a spinner;
// toggles draw nothing and close at once.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, terminals, focused, hc, run, props, closeOverlay, notify, shared, setShared, theme } from "herdr";

// pane -> stand-in terminal, read by the pane header (my-pane) to say lazygit is showing.
function mark(pane, terminal) {
  const m = { ...(shared("lazygit.shown") ?? {}) };
  if (terminal) m[pane] = terminal; else delete m[pane];
  setShared("lazygit.shown", m);
}

const LABEL = "lazygit.cwd";

// Where to open: the focused pane's folder, else a pane's in the space's active tab, else the space folder.
function here(s, f) {
  const ps = panes().filter((p) => p.cwd);
  const focusedPane = ps.find((p) => p.pane === f?.pane);
  if (focusedPane) return focusedPane.cwd;
  if (f?.cwd) return f.cwd;
  const active = (s.tabs ?? []).find((t) => t.active)?.id;
  return ps.find((p) => p.tab === active)?.cwd || s.folder;
}

// The live lazygit for this folder on the space's machine, if any.
function running(space, cwd) {
  return terminals().find((t) => t.state === "live" && t.labels?.[LABEL] === cwd
    && (t.address.includes("/") ? t.address.split("/")[0] : null) === (space.machine ?? null));
}

// Is this terminal one of ours (any folder)?
const ours = (address) => terminals().some((t) => t.address === address && t.labels?.[LABEL] != null);

// `hc run --bg` returns before the app's terminal list has the new terminal, and terminal.show
// with an unknown address does nothing. Wait until it appears (or give up after ~5s).
async function appear(cx, address) {
  for (let i = 0; i < 100; i++) {
    if (terminals().some((t) => t.address === address)) return;
    await new Promise((r) => cx.timer.after(50, () => r()));
  }
}

export default class Lazygit extends View {
  init(_props, cx) {
    const mine = props()?.overlay;
    cx.spawn(async (cx) => {
      try {
        const space = spaces().find((w) => w.active);
        const f = focused();
        if (!space || !f?.pane) return;
        // Showing a lazygit already (this folder's or another's): back to the pane's own terminal.
        if (f.shown && ours(f.shown)) {
          run("terminal.show", { pane: f.pane });
          mark(f.pane, null);
          return;
        }
        const cwd = here(space, f);
        const live = running(space, cwd);
        let terminal = live?.address;
        if (!terminal) {
          this.starting = true;
          cx.notify();
          const args = ["run", "--json", "--bg", "--rm", "--no-parent", "--label", `${LABEL}=${cwd}`, "--cwd", cwd];
          if (space.machine) args.push("--on", space.machine);
          args.push("--", "lazygit");
          const r = await hc(args);
          if (r.code !== 0) throw new Error(r.stderr || r.stdout || "hc run failed");
          const out = JSON.parse(r.stdout);
          terminal = out.address ?? out.terminal ?? out.id;
          if (!terminal) throw new Error(`no address in: ${r.stdout}`);
          if (space.machine && !terminal.includes("/")) terminal = `${space.machine}/${terminal}`;
          await appear(cx, terminal);
        }
        run("terminal.show", { terminal, pane: f.pane });
        mark(f.pane, terminal);
      } catch (e) {
        notify({ title: "lazygit", body: String(e.message ?? e), level: "error" });
      } finally {
        if (mine) closeOverlay(mine);
        cx.notify();
      }
    });
  }

  render() {
    if (!this.starting) return div();
    const t = theme();
    return h_flex().gap(10).items_center().px(16).h(40).rounded(10)
      .bg(t.raised ?? t.surface).border(1).border_color(t.border).text_color(t.foreground).text_size(13)
      .child(svg("mods/my-chrome/spinner.svg").size(14).flex_none().text_color(t.working).spin(2000))
      .child(div().font_medium().child("Opening lazygit…"));
  }
}
