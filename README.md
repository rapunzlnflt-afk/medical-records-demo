# MedRecords Demo

Public demo of MedRecords with fictional sample records. Data resets on refresh.

- **Live demo:** https://cleartrackapps.com/medical-records-demo/
- **Full app repo:** https://github.com/rapunzlnflt-afk/medical-records-keeper (changes there do not sync here)

## Rules to keep

- The demo uses its own database (`DEMO_DB_NAME` in `client/src/lib/db.ts`) and deletes only that one on load. All CleartrackApps apps and demos share the cleartrackapps.com origin, so they share one browser storage area. Never open or delete the full app's `MedicalRecordsKeeper` database.
- Sample people and records are fictional.
- Phone reminders are not in the demo. Sharing screens are previews.

## Release

GitHub Pages serves the `gh-pages` branch, not `main`:

1. Commit source changes to `main`.
2. Run `npm ci` and `npm run build`, which writes `dist/public`.
3. Commit the contents of `dist/public` to `gh-pages`, keeping `.nojekyll`.
