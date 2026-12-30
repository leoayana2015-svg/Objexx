# Objexx Agent Guide

This repository is maintained as a beginner-friendly software-development practice project. Leave the project clearer, safer, and easier for the next person or agent to continue.

## Start here

1. Read `README.md`, `docs/PROJECT_STATUS.md`, `docs/DEVELOPMENT_WORKFLOW.md`, and the most recent `docs/WORKLOG.md` entry.
2. Inspect the current Git status before editing. Preserve unrelated user work.
3. State the goal, the smallest safe change, and the validation you will run.

## Safety and privacy rules

- Never add `.objexx-data/`, `.env*`, browser sessions, tokens, passwords, screenshots containing personal data, or generated output to Git.
- The local dev account system is a prototype only. Do not deploy it, invite real users to it, or present it as secure authentication.
- Treat every media asset as unapproved until its source, author, license, and redistribution permission are recorded in `docs/ASSET_REGISTER.md`.
- For every GitHub push that adds or changes something players can see or do, include an in-game News update in `src/news.js` in the same push, with the release date and build number. Cover each addition, keep the newest posts first, and verify the headlines on Home and the articles in News before pushing.
- The owner requested on 2026-12-29 that each completed Objexx change be pushed to this repository on GitHub. After testing, commit the intended files, push the current branch to its configured upstream, and verify the remote commit. Respect later instructions to hold a change locally. Never force-push.
- Publishing a build, deploying a server, or contacting third parties requires a separate explicit request.

## Development loop

1. Break work into a small, testable unit.
2. Use subagents for bounded, independent work such as repository audits, focused research, test design, or code review. The primary agent owns final decisions and integration.
3. Make the smallest implementation change that satisfies the unit.
4. Run the relevant check. Run `npm run build` after JavaScript, CSS, HTML, or Vite-config changes; use a browser check when a user-visible flow changes.
5. Update `docs/WORKLOG.md`; update `docs/PROJECT_STATUS.md`, `docs/DECISIONS.md`, or a focused document when behavior, constraints, or architecture changed.
6. Make a focused commit at each verified stopping point. Use an imperative message, for example `Add Thursday Vault eligibility rules`.

## Handoff quality bar

Every meaningful change should leave enough context for a new agent to answer:

- What changed and why?
- Which files and systems are involved?
- How was it checked?
- What remains risky, incomplete, or undecided?
- What is the next smallest useful task?

Explain important tradeoffs in plain language. This project is also a learning record for its owner.
