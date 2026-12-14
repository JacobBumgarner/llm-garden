---
name: plan-review
description: Share a plan with teammates for feedback, help a teammate review a plan while they read it, and work the feedback back into the plan before build. Three modes, share, review, and respond. Use when the user says plan-review, wants feedback on a plan before building, asks for help reviewing a teammate's plan, or points at feedback on their own plan.
---

# Plan review

A plan from orchestrate is the author's record, written with their agents.
Teammates review it before anything is built. This skill covers both sides.
The author shares the plan and takes the feedback back in. The reviewer's
agent sits beside the reviewer while they read and helps them check it.

The skill does not know where plans are shared or how a shared plan is
shown. The user names the place. The place's instructions are its own
`AGENTS.md`, or `CLAUDE.md` when it has none. They say how to publish there
and where feedback goes. Follow them. If the place has no instructions, ask
the user how to publish there and where feedback comes back.

The plan's sections, `base:` line, `scratch/` dir, Review record, `(open)`
marks, and `----` fold are defined in the Plan file section of the
`orchestrate` skill. A plan that does not follow that template can still be
shared and reviewed, without labels.

The person judges the design. The agent checks facts. On the reviewer's
side, the agent states what the code says without being asked, and gives an
opinion on the design only when the reviewer asks for one.

## Modes

- **share.** The author, after design review and the fresh-reader check,
  before compaction and build.
- **review.** A teammate, while they read the shared plan.
- **respond.** The author, once feedback is in.

Invoked without a mode, ask which one, unless the request makes it plain.

## Sessions

Each mode needs only files, so none depends on an earlier conversation.

- **share** runs in the author's session right after orchestrate approves
  the plan, or in a new or compacted session. It reads the plan file.
- **review** runs in a new session on the reviewer's machine, started in
  the reviewer's checkout of the code. It must not carry the author's
  conversation. Its fact check is worth having because it knows only what
  the plan, the shared files, and the code say.
- **respond** runs in a new or compacted session. It reads the plan file
  and the feedback.

## Labels

A plan is read in one place and discussed in chat, so both use the same
short labels. They come from order in the file and are never written into it.

- `D1`, `D2`, ... are the list items under `### Decisions`, or under a
  hub's `## Decisions`.
- `S1`, `S2`, ... are the list items under `### Success criteria`.
- `A1`, `A2`, ... are the list items under `## Review asks`.

Each counts from 1 in file order. A **round** is one share and its
respond. An item added between rounds moves the labels after it, so
feedback is read against the version it was written for.

## Feedback form

One block per reviewer per round.

```
verdict: go | go with changes | talk first
- D1: a single-url server with a dev host passes on prd. Can CI reject non-prd hosts?
- A2: a missing draft is fine, if the load error names the missing server.
- Missing: nothing covers access by AD group.
```

- `verdict` is the reviewer's own call. `talk first` means the reviewer
  wants a conversation before build.
- At most three items. Each starts with a label, or with `Missing:` for
  something the plan does not cover.
- The reviewer writes or approves every word.

## share

1. **Check the step.** Share normally runs right after orchestrate prints
   its approval message. If the `step:` line and the Review record do not
   show that design review ended in approval, say so and ask whether to
   share anyway. An early share is the user's call.
2. **Review asks.** Show the `## Review asks` section if there is one, and
   ask whether it stands. If there is none, offer candidates drawn from the
   `(open)` items and the `Fails when` lines, one line each, and ask the user
   to write or approve the wording. Only the user's wording goes in the
   file. At most three.
3. **Shared files.** List what is in the plan's `scratch/` dir and ask which
   to share. Recon reports often back up claims a reviewer will check.
   Drafts and request notes are often stale. Share only what the user names.
4. **Step line.** Note the current `step:` value, then set it to
   `external feedback`. Add `step-before-feedback: {value}` under it, so
   respond can restore it.
5. **Publish.** Ask where, unless the user already said. Follow the
   place's instructions to publish the plan and the shared files, and to set
   up where feedback arrives. Name the reviewers the user gives.
6. **Report.** Say where the plan is shared and where feedback will arrive.
   Say that respond runs when the feedback is in.

## review

The reviewer reads the plan wherever it is shared. The agent works beside
them in a terminal.

1. **Inputs.** The plan, as a local path, a URL, or a command that prints
   it. Any shared files. The code the plan changes, as a local checkout.
   Ask for what is missing. The commit to check against is the last entry
   on the plan's `base:` line, which before build is the only one. If the
   checkout does not have it, run `git fetch`. Read the code at that commit
   with `git show {base}:{path}` and `git grep {pattern} {base}`, unless
   `HEAD` is that commit. Never check out or switch branches in the
   reviewer's working tree.
2. **Prep.** Read the plan and the shared files. Then check each concrete
   claim about the code against the code at `base:`. A claim names a file, a
   function, a count, a behavior, or what exists and what does not. Do this
   while the reviewer reads the Problem. Reply in one or two lines, such as
   `Ready. Checked 14 claims against lrl-xai-delphi@c7316c5e. D1 and Details
   paragraph 3 don't match the code.` No summary. The reviewer has the plan
   open.
3. **While reading.** Answer what the reviewer asks, by label or quote. Give
   file:line for claims about the code. Say plainly when the plan does not
   cover something. When the reviewer says "note" followed by text, append
   the text, with the label it concerns, to
   `${TMPDIR:-/tmp}/plan-review/{plan-name}/notes.md`, and say where it is.
   If that file already exists from an earlier session, say so and ask
   whether to keep or clear it. Give an opinion on the
   design only when asked. When asked "what would you have chosen" or "argue
   the other side", answer from the Problem and the code, not from the
   plan's own reasoning.
4. **Draft.** When the reviewer says draft, build the feedback form from
   their notes only. Ask for the verdict. Never pick it. Then list any code
   mismatch from prep that is not in the notes, and ask whether to add it.
   If notes and added mismatches come to more than three, the reviewer picks
   the three.
5. **Post.** Show the final block. Once the reviewer approves it, post it
   where the place's instructions say feedback goes. If there are none,
   print it for the reviewer to send.

## respond

1. **Collect.** The user points at the feedback: a URL, a file, or pasted
   text. Read every block. Each block needs a reviewer's name. Ask the user
   for any that are missing.
2. **Record.** Add a `### External` subsection to the Review record, after
   `### Delegates`, if it is not there. Each reviewer's verdict is one
   entry, then each item is one entry, in the Review record's form:
   ```
   Q  verdict: go with changes  (external: {reviewer})
   A  what moved overall, or that nothing did

   Q  the item as written  (external: {reviewer}, {label})
   A  the answer, and what moved
   ```
3. **Conversation.** Go through the items with the user, the way
   orchestrate holds design review. Give each item in a line with what you
   would do. The user sets the depth. Take `talk first` verdicts first, and
   say that the reviewer asked to talk. Change the plan as each answer
   lands. A correction edits the line it corrects.
4. **Re-check.** If anything above the plan's `----` changed, send one
   fresh-reader pass with agent `rubato:fresh-reader`, the repo, and the
   plan file path. This is one pass, not orchestrate's two-pass check. Sort
   its findings as orchestrate does. A finding that needs the user is asked
   now, in this session.
5. **Reply.** Reply where the feedback came from, one line per item with
   what moved. Close or resolve it if the place's instructions say to.
   Republish the plan there if the user asks.
6. **Back to orchestrate.** Restore `step:` from `step-before-feedback:` and
   delete that line. Delete the Review asks that were answered. If the plan
   was approved before it was shared, print orchestrate's approval message
   with the compact command and `implement`. If it was shared early, say
   that orchestrate picks up at the restored step.

## Prose

Every line for a person follows orchestrate's Prose rules. Lead with the
point. Short sentences. No em dashes or semicolons. Concrete names in
backticks.
