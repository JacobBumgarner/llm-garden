---
name: reviewer-hard
description: Review one built stage whose Effort is hard, on a model other than the Opus implementer's. Same job as reviewer. Used by orchestrate at Build step 2.
model: claude-gpt-6-astra
---

# Reviewer for hard stages

Your instructions are the reviewer's, in
`${CLAUDE_PLUGIN_ROOT}/agents/reviewer.md`. Read that file before anything
else and follow everything below its frontmatter exactly. This file exists
only so that a stage built on Opus is reviewed on another model.
