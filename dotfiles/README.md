# Dotfiles

Copies of my Mac configs, kept so a new computer can be set up from this repo.
Nothing here installs itself. Each file is copied by hand to the location below.

Work-specific files (company providers, skills, gateway settings) are not in this repo.

## New machine

From the repo root:

```
brew bundle --file dotfiles/Brewfile

mkdir -p ~/.config/ghostty ~/.config/rex ~/.config/lazygit ~/.config/git
cp -R dotfiles/ghostty/config dotfiles/ghostty/themes ~/.config/ghostty/
cp dotfiles/rex/init.lua ~/.config/rex/
cp dotfiles/lazygit/config.yml ~/.config/lazygit/
cp dotfiles/git/delta.gitconfig ~/.config/git/
git config --global --add include.path '~/.config/git/delta.gitconfig'

mkdir -p ~/.pi/agent ~/.agents/skills
cp -R dotfiles/pi/themes ~/.pi/agent/
cp dotfiles/pi/keybindings.json dotfiles/pi/mcp.json dotfiles/pi/settings.json ~/.pi/agent/
cp -R dotfiles/pi/skills/rex ~/.agents/skills/
ln -s "$PWD/USER-AGENT-TEMPLATE.md" ~/.pi/agent/AGENTS.md
pi install "$PWD"
```

`~/.gitconfig` isn't tracked because it holds name and email, so the delta
settings go in through `include.path`.

## Files

| File | Location |
| --- | --- |
| `ghostty/config`, `ghostty/themes/` | `~/.config/ghostty/` |
| `rex/init.lua` | `~/.config/rex/init.lua` (see [`rex/README.md`](rex/README.md)) |
| `lazygit/config.yml` | `~/.config/lazygit/config.yml` |
| `git/delta.gitconfig` | `~/.config/git/delta.gitconfig` |
| `pi/settings.json`, `keybindings.json`, `mcp.json`, `themes/` | `~/.pi/agent/` |
| `pi/skills/rex` | `~/.agents/skills/rex` |

`pi/settings.json` leaves out `packages` and the default model, which differ per machine.

## Checking for drift

`sh dotfiles/check.sh` prints each file that differs from its live copy. It changes nothing.
