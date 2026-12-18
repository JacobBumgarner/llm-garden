-- Rex config. Migrated from Herdr and Ghostty, which had no bindings Rex could take.

local TERMINAL = "com.superlogical.terminal"
local HOME = os.getenv("HOME") or ""

local function trim(s)
  return (s:gsub("^%s+", ""):gsub("%s+$", ""))
end

local function short(dir)
  if HOME ~= "" and dir:sub(1, #HOME) == HOME then
    return "~" .. dir:sub(#HOME + 1)
  end
  return dir
end

-- The folder of the program in the focused pane, widened to its git repository.
local function lazygit_dir(cwd)
  local dir = cwd
  if dir ~= nil and dir:sub(1, 1) == "~" then
    dir = HOME .. dir:sub(2)
  end
  if dir == nil then
    local p = rex.block.call(TERMINAL, "process", {})
    local fg = p and (p.foreground or p.child)
    dir = fg and fg.cwd
  end
  if dir == nil or dir == "" then
    dir = HOME
  end
  local r = rex.exec({ "git", "-C", dir, "rev-parse", "--show-toplevel" }, { timeout = 5 })
  if r ~= nil and r.ok then
    dir = trim(r.stdout)
  end
  return dir
end

-- Zooms lazygit to fill the tab. shift+cmd+enter undoes the zoom and leaves it floating.
local function zoom(block_id)
  local _, e = rex.session.zoom_block{ block_id = block_id, zoom = true }
  if e ~= nil then error(e, 0) end
end

-- shift+cmd+l shows a zoomed, floating lazygit for the focused pane's repository,
-- like the lazygit mod in Herdr. Pressing it in lazygit hides lazygit and leaves it
-- running, so the next press brings it back as you left it. Each tab keeps one
-- lazygit per repository. q in lazygit quits it.
rex.action{
  name = "lazygit",
  title = "Toggle lazygit",
  description = "Shows a floating lazygit for the focused pane's repository, or hides it.",
  category = "Git",
  keywords = "git lazygit float toggle",
  args = { cwd = "string?" },
  run = function(ctx, args)
    local view, err = rex.session.view{}
    if view == nil then error(err, 0) end

    -- The tab that holds the focused pane, and the layer the pane is in.
    local win, here
    for _, w in ipairs(view.windows or {}) do
      for _, l in ipairs(w.layers or {}) do
        for _, b in ipairs(l.blocks or {}) do
          if b.block_id == ctx.block_id then
            win, here = w, l
          end
        end
      end
    end
    if win == nil then
      for _, w in ipairs(view.windows or {}) do
        if w.window_id == view.active_window_id then win = w end
      end
    end
    if win == nil then error("no tab to show lazygit in", 0) end

    -- Pressed in lazygit: hide it and go back to the pane underneath.
    if here ~= nil and here.kind == "floating" then
      for _, b in ipairs(here.blocks or {}) do
        if (b.label or ""):sub(1, 8) == "lazygit " then
          local _, e = rex.session.set_layer_state{ layer_id = here.layer_id, state = "minimized" }
          if e ~= nil then error(e, 0) end
          return
        end
      end
    end

    local dir = lazygit_dir(args.cwd)
    local label = "lazygit " .. short(dir)

    -- This tab already has a lazygit for the repository: bring it back.
    for _, l in ipairs(win.layers or {}) do
      if l.kind == "floating" then
        for _, b in ipairs(l.blocks or {}) do
          if b.label == label then
            local _, e = rex.session.set_layer_state{ layer_id = l.layer_id, state = "normal", focus = true }
            if e ~= nil then error(e, 0) end
            zoom(b.block_id)
            return
          end
        end
      end
    end

    local made, e = rex.session.new_layer{
      window_id = win.window_id,
      bounds = { 0.05, 0.05, 0.9, 0.9 },
      layout = rex.layout.block{
        flavor = TERMINAL .. ".shell",
        label = label,
        options = { command = { "lazygit" }, cwd = dir },
      },
      focus = true,
    }
    if e ~= nil then error(e, 0) end
    zoom(made.block_ids[1])
  end,
}

rex.bind("shift+cmd+l", "lazygit")
