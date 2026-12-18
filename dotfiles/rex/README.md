# Rex

My [Rex](https://www.superlogical.com/rex) config. The [dotfiles README](../README.md)
lists where it goes.

| File | Location |
| --- | --- |
| `init.lua` | `~/.config/rex/init.lua` |

`init.lua` defines one custom action, `lazygit`, bound to `shift+cmd+l`. It
shows lazygit for the focused pane's git repository in a floating pane zoomed
to fill the tab. Pressing the key in lazygit hides it and leaves it running,
and the next press brings it back as it was. Each tab keeps one lazygit per
repository, and `q` in lazygit quits it. `shift+cmd+enter` undoes the zoom and
leaves lazygit floating. The action is also in the command palette as "Toggle
lazygit".

Rex already shows agent status, so there's no config for it. The Activity
view (`cmd+.`) lists which agents are working and which are waiting on me.

After editing the live file, check it and reload Rex:

```
rex config check
rex config reload
```
