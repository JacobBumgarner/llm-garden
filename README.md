# llm-garden
A public repo of agent skills, prompts, `pi` extensions, and other preferences I
have for building software with LLMs.

I am actively experimenting with the process of creating software with LLMs. Developing software with LLMs 
has an inverse relationship between acceleration and my sense of connectedness to the projects I'm building. 
I'm interested in taking advantage of the capabilities of LLMs, but I am not comfortable losing touch with
the projects I'm building. This repo represent my ever-evolving experimentation with using this new technology.

Skills in this repo follow the [Agent Skills spec](https://agentskills.io/specification)
and install into both `pi` and Claude Code.

These days I am exclusively using the `pi` harness for development work.

### Contents

- [pi extensions](#pi-extensions)
- [Skills](#skills)
- [Installation](#installation)
  - [pi](#pi)
  - [Claude Code](#claude-code)
- [Configs](#configs)
- [Archive](#archive)

## pi extensions

Extensions I've vibe-coded to adapt `pi` to my workflow preferences.

| Extension | Details |
| --- | --- |
| `ask` | A tool to let the agent ask the user questions in a structured manner. Includes multi-select, code previews, and open input. |
| `subagent` | A tool for subagent deployment by the main agent. Subagents can run in the foreground or background and can be paused, resumed, and steered. Agent files use the Claude Code format, and agents in another plugin's `agents/` directory load as `plugin:name`, such as `rubato:critic`. A `model` on `start` overrides the agent's model for one run, and `haiku`, `sonnet`, `opus`, and `fable` resolve to the models in `extensions/models.ts`. `/subagents` (or `Option+a`) shows an overlay of subagents. |
| `rename` | Renames the session based on conversation context, a supplied sentence, or a supplied hyphenated name. |
| `editor-border` | Paints the session title and a running-subagent badge on the editor top border. |
| `stash` | `ctrl+s` stashes the editor text so you can send a new message, change settings, etc. |
| `focus-mode` | Collapses tool calls in the transcript into one-line summaries. Allows for easier viewing of summarized agent activity. |
| `footer` | My custom footer for pi. |
| `breath` | A one-cell box-breathing pacer in the footer status area. `/breath` toggles it, `/breath <theme role \| #rrggbb>` colors it. Disable the extension if you don't want it. |
| `final-marker` | Draws a full-width rule above the assistant message that ends a turn, so the final answer stands out from intermediate narration between tool calls. |
| `clean-copy` | Cleans fullscreen mouse selections before they reach the clipboard: strips the transcript gutter and restores the agent's own line breaks by finding the selection in the session's message text, so a sentence pi wrapped across rows copies as one line. |
| `aside` | `Option+/` (or `/aside`) shows and hides a side panel over the conversation, holding a second agent with its own context and the main agent's tools. It sees what the main agent has done, can read the repo, run commands, and use MCP tools such as web search, and leaves the main session untouched. `/aside new`, or `/new` typed in the panel, starts a fresh side agent and keeps the old session on disk. `/resume` in the panel lists this main session's earlier asides and reopens the one picked, with the feed resuming where that aside left off. `/model [filter]` switches the side agent's model. Typing `/` in the panel offers these commands, and `@` completes paths. The shown panel keeps keyboard focus, so when the main agent asks a question its form waits below, the panel's status line says so, and `Option+/` hides the panel and moves to the form. Its conversation is saved as a pi session under `~/.pi/agent/aside-sessions/` and reopens with the main session. |


## Skills

These two skills are the primary way I develop software with LLMs. 

New work, features, fixes, etc. start with me invoking the `/orchestrate`
command. The orchestration skill guides the user and agents through a dev
lifecycle until the work is complete. I organize agent commits with `/commit-flow`,
which is a built-in step of the orchestration review. 

There are many other workflows around, but these are mine :) 

| Plugin | Skill | Details |
| --- | --- | --- |
| `rubato` | `orchestrate` | A phased development wrkflow where agents design and build while the user reviews at fixed checkpoints. Aims to place the dev into a "tech lead" position rather than author. Four phases: discovery (Q&A and recon), whiteboard (iterated design, presented as a pitch and the questions it survived), plan (staged into ordered, verifiable units), and build (implement, review, cleanup, and a final report against what was approved). |
| `rubato` | `plan-review` | Shares an approved plan with teammates before build, sits beside a reviewer as a fact-checker while they read, and works the feedback back into the plan. Knows nothing about where plans are shared: the destination's own `AGENTS.md` says how. |
| `rubato` | `commit-flow` | Rewrites a branch of agent commits into a series of semantic commits a person can read, checks that the final code is unchanged, drafts the PR body, and folds the user's fixes back in. |


## Installation

### pi

```
pi install git:github.com/JacobBumgarner/llm-garden
```

Update with `pi update --extensions`.

### Claude Code

```
/plugin marketplace add JacobBumgarner/llm-garden
/plugin install rubato@llm-garden
```

Update with `/plugin marketplace update llm-garden`.

## Configs

[`dotfiles/`](dotfiles/) holds my Mac configs and the new Mac setup steps.
The terminal app I'm using at the time has its own folder and README there,
currently [`dotfiles/rex/`](dotfiles/rex/).

## Archive

`archive/` keeps tools and configs I've stopped using. Nothing under it is
installed or loaded. [`archive/herdr/`](archive/herdr/) holds my
[Herdr](https://herdr.dev) setup from before I moved to Rex, and
[`archive/cmux/`](archive/cmux/) holds my
[cmux](https://github.com/manaflow-ai/cmux) setup from before I moved to Herdr.

