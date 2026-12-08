# Dotfiles

My Mac configs, plus an install script so they move to a new computer.

## New Mac setup

From the repo root:

```
brew bundle --file dotfiles/Brewfile   # lazygit, delta, gh, ripgrep, tmux, tuicr, ghostty, herdr
sh dotfiles/install.sh                 # copy configs into place, add the delta include to ~/.gitconfig
```

`install.sh` copies one way, repo to live. It refuses to overwrite a live file
that differs from the repo copy, so merge or move the existing file first. To
keep a live edit, copy it back into `dotfiles/` by hand before committing.

`~/.gitconfig` itself isn't tracked (it holds name and email). The script adds
an `include.path` pointing at `delta.gitconfig` instead.

`pi` installs separately. See [Installation](../README.md#installation) in the
main README.

## Files

| File | Location |
| --- | --- |
| `ghostty/config` | `~/.config/ghostty/config` |
| `herdr/` | `~/.config/herdr-app/` (layout, mods, and `keys.json`, see [`herdr/README.md`](herdr/README.md)) |
| `lazygit/config.yml` | `~/.config/lazygit/config.yml` |
| `git/delta.gitconfig` | `~/.config/git/delta.gitconfig` |
