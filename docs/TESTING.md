# Testing

## Required baseline

After changing JavaScript, HTML, CSS, or Vite configuration, run:

```bash
npm run build
```

This catches syntax, bundling, and import problems. A successful build is necessary but does not prove gameplay works.

## Browser checks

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
