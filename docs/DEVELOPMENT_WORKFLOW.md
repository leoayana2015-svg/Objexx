# Development Workflow

Use this loop for every feature, fix, or investigation. Its purpose is to make small progress easy to understand and easy to undo.

## 1. Define a small outcome

Write one sentence describing the behavior to add or fix. List two to five acceptance checks. Prefer a thin slice over a broad rewrite.

Example: "A player who arrives in Objexx City at least ten minutes before a Thursday Vault opens is marked eligible."

## 2. Orient before editing

Read `docs/PROJECT_STATUS.md`, the latest `docs/WORKLOG.md` entry, and the relevant source area. Check `git status --short --branch` so you do not accidentally include someone else's changes.

## 3. Build and verify

- Update only the files needed for the outcome.
- For player-facing changes, add or update a dated post at the top of `src/news.js`. Use the release commit’s count for `build`. For a single new commit, add one to `git rev-list --count HEAD` and verify it after committing. Keep release numbers on older posts unchanged. Explain what players can do and where to find it. Home shows the first four titles. Open the new post from Home and check the archive in News.
- Run `npm run build` after application or Vite-config changes.
- Test the affected player flow in a browser whenever the change is visible or interactive.
- If a check fails, record the failure and its next step rather than claiming the task is complete.

## 4. Record the handoff

Add a dated entry to `docs/WORKLOG.md` containing the change, validation, learning, and next task. Update `docs/PROJECT_STATUS.md` if current behavior or priorities changed. Add a dated entry to `docs/DECISIONS.md` when choosing between meaningful alternatives.

## 5. Commit the verified slice

Before each GitHub push, check the outgoing changes against the in-game News posts. Include `src/news.js` in the same push as every player-facing update. Related changes can share one dated post as long as it covers each addition.

Make a small commit with an imperative summary, for example:

```bash
git add src/main.js docs/WORKLOG.md
git commit -m "Add city arrival eligibility tracking"
```

Use a branch and pull request for larger or risky work. Stage only the paths involved in the change. The owner has requested a GitHub push for every completed Objexx change. After a successful check and commit, push the branch to its upstream and verify the remote commit. Keep local media and private data out of the repository. Deployment requires a separate request.

## Using subagents well

Subagents are useful for parallel read-only tasks: asset audits, test plans, source-map summaries, focused research, or a review of a finished diff. Give each a bounded question and ask for findings, not wide-ranging edits. The primary agent checks the findings, makes the final changes, and owns the handoff.
