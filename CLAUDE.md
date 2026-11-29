# haphazard-reader: working agreement

Private fork of Radaric (kirillgreen/radaric-pro, AGPL-3.0) for Yuval's own use.
Two AI sessions work on it. They cannot see each other; this repo is the only thing they share.

| Name | Where | Role |
| --- | --- | --- |
| **PM** | claude.ai chat | Plans, writes the spec and task briefs, writes product code and tests, reviews, merges |
| **Engineer** | Claude Code on the Dell | Builds, deploys, runs and measures on the Dell. Small fixes needed to get a task running |

Yuval carries prompts from PM to Engineer and pastes reports back.

## Who writes what

| Paths | Writer |
| --- | --- |
| `lib/`, `app/`, `components/`, `prisma/`, `__tests__/`, `docs/haphazard/SPEC.md`, `docs/haphazard/TASKS.md` | PM |
| `deploy/` (compose overrides, env templates, run scripts), `docs/haphazard/results/` | Engineer |

One writer per path. If a task needs a change in a PM path to run at all, make the smallest fix, explain it in the report, and let PM review it.

## Rules for the Engineer

1. Start every task with `git checkout main && git pull`, then create a new branch named `eng/<task-number>-<short-name>`.
2. Do only what the task asks, then stop. Do not start the next task.
3. Never edit `docs/haphazard/SPEC.md`. If the spec is wrong, stop and report it.
4. Write results to `docs/haphazard/results/<task-number>.md`, push the branch, open a pull request, and **do not merge it**.
5. End with a report that makes sense on its own: what ran, what passed, what failed, what is untested, and the branch name.
6. If something fails twice for the same reason, stop and report. Do not work around it.
7. Run `git status` before every commit. Never commit `.env`, keys, tokens, database dumps, or real feed content.

## Fork rules

- **Stay mergeable with upstream.** Put new behaviour in new files (`lib/haphazard/`, `components/haphazard/`) and keep edits to existing files small.
- The `upstream` remote is read-only. Never push to it.
- Upstream's `.github/workflows` also run in this repo. Don't change them without asking PM.

## Deployment target

The Dell: Docker, tailnet only, no public hostname. `SELF_HOSTED=true`.
