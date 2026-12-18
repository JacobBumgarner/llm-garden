# Herdr

This folder holds a personal [Herdr](https://herdr.dev) layout, mods, and key
bindings. `dotfiles/install.sh` copies them into place.

| File | Location |
| --- | --- |
| `layouts/greenhouse.json` | `~/.config/herdr-app/layouts/greenhouse.json` |
| `mods/my-agents/` | `~/.config/herdr-app/mods/my-agents/` |
| `mods/my-projects/` | `~/.config/herdr-app/mods/my-projects/` |
| `mods/my-chrome/` | `~/.config/herdr-app/mods/my-chrome/` |
| `mods/my-tabs/` | `~/.config/herdr-app/mods/my-tabs/` |
| `mods/my-picker/` | `~/.config/herdr-app/mods/my-picker/` |
| `mods/my-pane/` | `~/.config/herdr-app/mods/my-pane/` |
| `mods/lazygit/` | `~/.config/herdr-app/mods/lazygit/` |
| `keys.json` | `~/.config/herdr-app/keys.json` |

`greenhouse.json` is a clone of Herdr's `main` layout with the
bottom status bar removed, the spaces block pointed at `my-projects`, and the
agents block at `my-agents`. `my-projects` clones the stock `spaces` mod and
lists each repo's tabs under it (session name, age, status), so several agents
on separate projects in one repo stay visible. `my-agents` clones `agents`:
its header shows the agent count and how many need you, and each row leads
with the session name, repo dim after it. It also names each tab after the pi
session its pane runs, so Herdr's own toasts ("Pi finished", then space / tab)
say the session instead of a tab number. A name typed by hand comes back when
pi drops its session. Both strip pi's `π - … - <folder>`
title decoration. `my-chrome` clones `workspace-chrome` with the logo and name
removed from the sidebar's top row. `lazygit` keeps one background lazygit per
space (an unlabeled `hc` terminal, so it never becomes a tab) and `cmd-shift-l`
shows it in place of the focused pane or puts the pane back; `q` in lazygit ends
that instance. `my-tabs` clones the tab bar and `my-picker` clones the `cmd-p` go-to popup. Both label tabs with the pi session name. `my-agents`
lists only working, blocked, and unseen-done agents, sized to its rows at the foot of
the sidebar. `my-pane` clones the pane header and shows a centered banner
while lazygit is standing in. `keys.json` rebinds the brackets: `cmd-shift-[ ]` walks the
projects tree (`my-projects.prev/next`), `cmd-ctrl-[ ]` moves between tabs in
the open space, `cmd-alt-[ ]` moves between splits, and `cmd-shift-c` folds or
unfolds every repo in the tree. `cmd-shift-l` is `mod.open:lazygit`. Herdr regenerates `jsconfig.json` and `gpui-kit.d.ts` inside each mod
folder on start, so those aren't tracked. After `install.sh`, pick the layout
with `herdr-app do layout.switch --name greenhouse` or `ctrl-shift-l`.
