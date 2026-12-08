## Python

Always run Python through `uv`. The project env is uv-managed, and bare `python` or
`python3` skips the project deps.

- Use `uv run python ...` and `uv run pytest ...`.
- Never use bare `python` or `python3` ❌

## Comments and docstrings

The default is no comment. The code says what it does, and the docstring says
what callers can rely on. An inline comment has to add something neither can.

### Inline comments

Write comments only when the code has a quirk the reader can't infer, such as:
- why an obvious alternative was rejected
- why a specific cast, flag, or call is there
- an ordering constraint the code depends on
- where a magic value comes from

Keep comments to a fragment or one sentence. Anything longer belongs in the
docstring or a linked design doc.

Delete comments that narrate the next line ("Increment counter", "If X, do Y,
otherwise Z") or echo the docstring. Same for section headers inside short
functions (`# Setup`, `# Loop`, `# Return`).

### Docstrings

- Keep docstrings short. A trivial helper gets one line. Write more only when the
  behavior needs context the code doesn't give.
- Lead with what the function does, in the imperative. Don't restate the name,
  signature, or types. Drop an Args, Returns, or Raises section that only
  echoes the signature.
- Describe behavior and guarantees, not placement. Don't say where a function
  lives or who calls it, since those claims go stale when code moves. If the
  function needs something from its caller, state that as a requirement on the
  caller.
- State the mechanism. Drop hedges and adjectives about how reliable or elegant
  the code is.
- Docstring private helpers too. Ruff only checks the public surface.
- Update the module header when you change what a file contains.

### Stand alone

Comments and docstrings describe the code as it is, not the process that
produced it. A future reader has the code and nothing else. Don't reference
plans, phases, stages, migrations, refactors, rollouts, "the new X", "the old
Y", "as discussed", "for MVP", or "eventually". Never point at `plan/` paths
from code. If a fact from that history matters, state the fact inline. The
history itself goes in a commit message or design doc.

## Call sites

Pass arguments by keyword when a call takes more than one argument, or when a
value's role isn't obvious. Single-argument calls, self-naming calls, and
builtin or stdlib methods with well-known signatures stay positional:
`len(items)`, `Path(config_path)`, `cfg.get("host", "localhost")`.

## Linting

Ruff enforces imports, modern syntax, docstrings (`D`), and signature type
annotations (`ANN`). The full rule set is in `pyproject.toml`.

- `uv run ruff check . --fix` fixes what it can. Surface the remaining lints
  for human review instead of suppressing them.
- `uv run ruff format .` formats.

Naming follows PEP 8: `CamelCase` classes, `snake_case` functions and
variables. Match an external API's casing only when wrapping it directly.

## Testing

Talk with the human about tests before implementing, and agree on success
criteria for the change. Tests should be meaningful and targeted at those
criteria.

- Run all tests with `uv run pytest`. Don't use `uvx pytest`, since pytest
  needs to import the project.
- Run one file with `uv run pytest tests/unit/test_foo.py`.
- `tests/unit` holds pure logic with no I/O. Anything that touches disk,
  subprocesses, services, or real data goes in a higher tier. The repo's own
  test notes define the tiers and what each may touch.

## Contributing

Branch off `main` with a prefix: `feat/`, `fix/`, `refactor/`, `maint/`,
`doc/`, `test/`, `junk/`. PRs need review from at least one team member before
merging.

**After finishing work, run `uv run prek run -a`.** Use
`uv run prek run -f <file>` for a single file. Don't count on the git
pre-commit hook. The hook only fires after `uv run prek install`, and agent
sessions usually haven't run that. Work that hasn't passed `prek run -a` isn't
done. Run `uv run pytest` before opening a PR.

Agents must not commit on a user's behalf unless asked.
