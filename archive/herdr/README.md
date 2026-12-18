# Herdr

My [Herdr](https://herdr.dev) setup, archived after I moved to
[Rex](https://www.superlogical.com/rex). Nothing here is installed or loaded.
Files keep the paths they had in the repo, relative to this folder.

| File | Installed to | What it did |
| --- | --- | --- |
| `dotfiles/herdr/layouts/greenhouse.json` | `~/.config/herdr-app/layouts/greenhouse.json` | Herdr's `main` layout without the bottom status bar, with the spaces block pointed at `my-projects` and the agents block at `my-agents` |
| `dotfiles/herdr/mods/my-projects/` | `~/.config/herdr-app/mods/my-projects/` | clone of `spaces` that listed each repo's tabs under it, with session name, age and status |
| `dotfiles/herdr/mods/my-agents/` | `~/.config/herdr-app/mods/my-agents/` | clone of `agents` that listed only working, blocked and unseen-done agents, and named each tab after its pi session |
| `dotfiles/herdr/mods/my-chrome/` | `~/.config/herdr-app/mods/my-chrome/` | clone of `workspace-chrome` without the logo and name in the sidebar's top row |
| `dotfiles/herdr/mods/my-tabs/` | `~/.config/herdr-app/mods/my-tabs/` | clone of the tab bar that labeled tabs with the pi session name |
| `dotfiles/herdr/mods/my-picker/` | `~/.config/herdr-app/mods/my-picker/` | clone of the `cmd-p` go-to popup that labeled tabs with the pi session name |
| `dotfiles/herdr/mods/my-pane/` | `~/.config/herdr-app/mods/my-pane/` | clone of the pane header that showed a banner while lazygit stood in for the pane |
| `dotfiles/herdr/mods/lazygit/` | `~/.config/herdr-app/mods/lazygit/` | one background lazygit per folder, shown in place of the focused pane with `cmd-shift-l` |
| `dotfiles/herdr/keys.json` | `~/.config/herdr-app/keys.json` | key bindings, listed below |

`keys.json` rebound the brackets. `cmd-shift-[ ]` walked the projects tree,
`cmd-ctrl-[ ]` moved between tabs in the open space, and `cmd-alt-[ ]` moved
between splits. `cmd-shift-c` folded or unfolded every repo in the tree, and
`cmd-shift-l` ran `mod.open:lazygit`.

Both `my-projects` and `my-agents` stripped pi's `π - … - <folder>` title
decoration. Herdr regenerated `jsconfig.json` and `gpui-kit.d.ts` inside each
mod folder on start, so those were never tracked.

Rex covers the pieces I used most. `~/.config/rex/init.lua` has the lazygit
toggle on `shift+cmd+l`, and Rex's Activity view (`cmd+.`) lists which agents
are working and which are waiting on me.

To bring Herdr back, move this folder's `dotfiles/herdr/` to the repo's
`dotfiles/herdr/`. Then restore its `install_file` lines in
`dotfiles/install.sh` and the `cask "herdr-app"` line in `dotfiles/Brewfile`,
which are both in git history. Pick the layout with
`herdr-app do layout.switch --name greenhouse`.
