#!/bin/sh
# Print each repo file whose live copy differs or is missing. Writes nothing.
DIR=$(cd "$(dirname "$0")" && pwd)
status=0

check() {
  if [ ! -e "$2" ]; then echo "missing: $2"; status=1
  elif ! diff -rq "$1" "$2" >/dev/null 2>&1; then echo "differs: $2"; status=1
  fi
}

check "$DIR/ghostty/config" "$HOME/.config/ghostty/config"
check "$DIR/ghostty/themes" "$HOME/.config/ghostty/themes"
check "$DIR/rex/init.lua" "$HOME/.config/rex/init.lua"
check "$DIR/lazygit/config.yml" "$HOME/.config/lazygit/config.yml"
check "$DIR/git/delta.gitconfig" "$HOME/.config/git/delta.gitconfig"
check "$DIR/pi/themes" "$HOME/.pi/agent/themes"
check "$DIR/pi/keybindings.json" "$HOME/.pi/agent/keybindings.json"
check "$DIR/pi/mcp.json" "$HOME/.pi/agent/mcp.json"
check "$DIR/pi/skills/rex" "$HOME/.agents/skills/rex"

[ "$status" = 0 ] && echo "no drift"
exit "$status"
