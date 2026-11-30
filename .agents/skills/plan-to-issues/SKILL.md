---
name: plan-to-issues
description: Split this repo's plan.md into GitHub issues with gh, one per unit of work, after a human has reviewed the split. Use when a plan is ready and has no issues yet.
---

# plan-to-issues

Turns `plan.md` into GitHub issues that workers can pick up cold. Easiest with `gh`, authenticated,
in a shell this agent can run.

## Steps

1. Read `plan.md`, `AGENTS.md` and `docs/adr/`.
2. Draft the split as a table: title · plan section · scope · done when · blocked by.
   One issue per unit of work.
3. **Stop and show the table to the human.** Publish nothing until they approve it.
4. Ask the human what every issue here must carry (fields, labels, wording), unless it is
   already written down in this session or in the repo. It is written down below, under
   "What every issue carries"; ask only if this plan needs something it doesn't cover.
5. Create each issue in dependency order, so blocked-by can cite real numbers:

   ```sh
   gh issue create --title "<title>" --body-file <tmp.md>
   ```

6. Record every issue URL from gh's output (not from memory) and reply with the list.

Closing one, with the closing comment from AGENTS.md:

```sh
gh issue close <n> -c "<closing comment>"
```

## What every issue carries

Approved by the lane's human on 2026-11-30 (plan morning-digest). Change it only with their yes.

- **First line, exactly:** `Source: plan.md § <n>`, where `<n>` is the plan's section number as
  written (`1`, `2a`). The reviewer sorts issues by this line.
- **Label:** `plan:<plan>`, the `plan:` value from `plan.md`'s frontmatter (e.g.
  `plan:morning-digest`). Create the label first if it doesn't exist.
- **Sections, in order:** `## Scope`, `## Done when` (the plan's own wording, checkable),
  `## Blocked by` (real issue numbers, or `—`; say when an issue can start before its blocker is
  merged but can't be done until it is), `## Worker` (suggested model: strongest for logic,
  cheaper for views and tests, or "harness + human" for steps that need the human).

Template:

```md
Source: plan.md § <n>

## Scope
<what to change, which files, the plan's constraints>

## Done when
<the plan's done condition>

## Blocked by
<#n, or —>

## Worker
<model suggestion>
```

### Steps that wait on someone else

A step whose "Done when" depends on a person outside the lane (a reviewer's look, an approval) is
its own issue, and it stays **open** after the harness has done its part. Comment what it waits
on, and close it only once that person has acted. Sending a link is not the same as it being
reviewed. Anything that must follow the review (e.g. the preview clean-up, ADR 0003) is blocked by
that issue.

## No `gh`

Steps 1–4 hold either way. GitHub reachable another way (a connector, the REST API, the web UI):
the same issues, made that way. GitHub issues out of reach altogether: write them as files in
`docs/issues/`, format in ADR 0004, then commit and push.

## Don'ts

- Don't paste the whole plan into one issue, and don't keep issues only in chat.
- Don't invent sections the plan doesn't have. If the plan is unclear, ask.
