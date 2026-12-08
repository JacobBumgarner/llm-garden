# cmux

My [cmux](https://github.com/manaflow-ai/cmux) setup, archived after I moved
to [Herdr](https://herdr.dev). Nothing here is installed or loaded. Files keep
the paths they had in the repo, relative to this folder.

| File | Installed to | What it did |
| --- | --- | --- |
| `dotfiles/cmux/cmux.json` | `~/.config/cmux/cmux.json` | cmux settings |
| `dotfiles/cmux/sidebars/agents.js` | `~/.config/cmux/sidebars/agents.js` | sidebar listing each pi agent's status, with bulk mark-read and close |
| `dotfiles/cmux/sidebars/projects.js` | `~/.config/cmux/sidebars/projects.js` | sidebar grouping workspaces by repo, with a "+" button to open a new project |
| `dotfiles/bin/cmux-pick-project` | `~/.local/bin/cmux-pick-project` | directory picker the projects sidebar's "+" button ran |
| `dotfiles/pi/extensions/cmux-needs-input.ts` | `~/.pi/agent/extensions/cmux-needs-input.ts` | pi extension that set the sidebar to "needs input" while a pi prompt was open |
| `plugins/subagent/extensions/cmux.ts` | loaded by the `subagent` plugin | mirrored live subagent runs onto the workspace progress bar (`done/total agents`) |
| `plugins/subagent/tests/cmux.test.ts` | | tests for `cmux.ts` |

The `subagent` plugin also set `CMUX_PI_HOOKS_DISABLED=1` on every delegate it
spawned, in `childEnv` in `plugins/shared/rpc.ts`. Without the flag, cmux's own
pi extension in each child reported to the parent's sidebar entry and reset its
status.

To bring cmux back, restore the files to their old paths, wire
`createCmuxProgress(created)` back into the registry setup in
`plugins/subagent/extensions/index.ts`, and add the `childEnv` flag back. The
`install_file` lines for the dotfiles are in git history for
`dotfiles/install.sh`, and the Homebrew entries were `tap "manaflow-ai/cmux"`
and `cask "cmux"`.
