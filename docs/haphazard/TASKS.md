# Tasks

Goals, in order: (1) fewer, better items, (2) one story per event, (3) daily email digest, (4) Yuval's own views and keyboard shortcuts.

## Task 1: Dell read-only check

Owner: Engineer. **Install nothing. Change nothing outside this repo.**

Clone the repo on the Dell if it isn't there yet, then record:

1. `uname -a`, `lsb_release -a`
2. `docker --version`, `docker compose version`
3. `node --version`, `npm --version` (it's fine if they're missing; the app builds inside Docker)
4. Free disk space on the Docker data root: `docker info --format '{{.DockerRootDir}}'`, then `df -h` on that path
5. Free RAM: `free -h`
6. Ports 3000 and 3001 in use? `ss -ltnp | grep -E ':(3000|3001)\b'`
7. Containers already using Postgres: `docker ps --format '{{.Names}} {{.Image}}' | grep -i postgres`
8. Tailnet IP of the Dell: `tailscale ip -4`

Pass: every item has a recorded answer, or a note saying why it couldn't be read.

Items 4 (data root path), 6, 7 and 8 contain private values (paths, ports, container names, IP). Follow
"Private values" in `CLAUDE.md`:

- Write the full table (item, value) to the private `haphazard-docs` repo, `radar/results/1.md`.
- Write `docs/haphazard/results/1.md` here with the same rows, but for items 4 (path only), 6, 7 and 8 the value is
  **recorded privately**. Free space and RAM sizes, OS and software versions may stay.

Push the branch, open a PR, stop and report.

Status: done in the private predecessor repo before this rule existed. Its results were not carried over.
