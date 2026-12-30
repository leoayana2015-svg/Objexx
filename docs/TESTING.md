# Testing

## Required baseline

After changing JavaScript, HTML, CSS, or Vite configuration, run:

```bash
npm run build
```

This catches syntax, bundling, and import problems. A successful build is necessary but does not prove gameplay works.

Run the private-preview build and security integration suite with:

```bash
npm test
```

The suite verifies access gating, cookie behavior, login limits, security headers, traversal denial, disabled legacy APIs, WebSocket authentication/origin checks, payload isolation, logout revocation, approved-assets-only output, and absence of embedded identity metadata/local paths.

## Browser checks

Use a disposable local server with a fresh data directory and a separate Chrome profile. Confirm guests can read posts and open author pages. Sign in with a test account and check comments, Forum posts and replies before and after reloading. Confirm new posts display 2016 and earlier posts retain their years.

In Videos, preview a short disposable WebM or MP4, post it, filter by place, refresh, seek and close the player. Confirm the menu music resumes only when enabled. Check a different browser cannot delete the upload, then cancel and confirm deletion as the owner.

For discussion navigation, try these checks with disposable posts in both a Forum thread and a map discussion.

1. Post replies several levels deep. Add unrelated replies between them. Leave a reply draft open.
2. Follow **In reply to** twice. Check the highlighted post each time. Use **Back to reply** twice. Focus should return to each exact reference, and the draft should remain intact.
3. Try the same path with Tab and Enter at phone width. Confirm that two posts with the same author and text lead to the right parents.
4. Delete an intermediate reply and refresh. Its descendants should remain readable with a plain deleted-parent label.

Use the development server for user-visible work:

```bash
npm run dev
```

Then exercise the changed flow in a browser. Useful checks include:

- character selection and entering the 3D world;
- keyboard/controller movement after movement changes;
- account/profile/social flows after UI or API changes;
- city and neighborhood transitions after world changes;
- vehicle enter, visible seated character, forward/reverse, steering, collision, and exit after vehicle changes;
- desktop and narrow/mobile layouts after layout changes.

Record the exact scenario and result in `docs/WORKLOG.md`. Store screenshots only when they help review a specific change, and do not commit screenshots that could contain user data.

## Server changes

When `vite.config.js` changes, restart the development server before testing. Treat the local account database as private; use synthetic test data and never commit it.
