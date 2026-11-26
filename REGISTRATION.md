# Programme registration

Open **Join the programme** in the homepage hero. On desktop it sits opposite the South Delhi goal; on mobile it follows Play/Continue. It opens a shared, scrollable modal form. Escape or Close returns focus to its trigger; backdrop taps do not close it. In-session drafts survive closing. Quick play requires no Firebase session. Student names and school names use manual entry until a school list/private roster is supplied. The form does not publish names. Anonymous Auth identifies the submitting browser, not the participant; a shared device can create multiple registrations.

The supplied web config is in ignored `.env.local`. `.env.example` lists the variable names. Restart Vite after changing them. Analytics is not initialized. Enable **Authentication → Sign-in method → Anonymous** and create the Firestore database in `humas-waste-management` before live submissions.

Each submission gets a random UUID, retained with its immutable payload for retries during the open form. A transaction checks the ID and creates an unverified record with `submitterUid` and `createdAt: serverTimestamp()`. An acknowledged existing identical record counts as a successful retry. No browser updates/deletes/listing are allowed. A new registration clears only the form; game progress stays intact. Closing/reloading the page abandons the in-memory attempt; do not reload to retry an uncertain write. Use the Retry button.

## Local checks

Java 17+ is needed for the pinned emulator CLI.

```
npm run test:registration:rules
npm test
npm run build
```

For normal browser testing, start emulators and a separate dev server:

```
npx firebase emulators:start --only auth,firestore --project demo-jyoti
VITE_FIREBASE_USE_EMULATORS=true npm run dev -- --host 127.0.0.1 --port 5176
node scripts/verify-registration.mjs
```

The emulator flag always uses `demo-jyoti`, never the production project. Use only fictional details. To see saved records locally, use the emulator REST endpoint `http://127.0.0.1:8080/v1/projects/demo-jyoti/databases/(default)/documents/registrations` from a local development tool with the emulator-only header `Authorization: Bearer owner`. Never use this test header for production. In production, an authorised project administrator can inspect **Firestore Database → Data → registrations** in Firebase Console. Confirm `status: unverified`, a submitter UID and server timestamp. The app announces success only after the transaction completes; it does not send email/SMS.

## Rules deployment (review first)

No pre-existing Firebase config/rules were present in this checkout. Deployed rules have NOT been fetched or replaced. Before deploying, copy any existing rules for unrelated collections from Firebase Console into `firestore.rules` and test the merged file. Overlapping wildcard `allow` rules can bypass the registration restrictions and must be reviewed. Deploying a file replaces the database's ruleset; it is not a patch.

After merging and testing, the exact deployment command is:

```
npx firebase deploy --only firestore:rules --project humas-waste-management
```

No rules or fictional registrations are deployed by the emulator tests.

## Completed runs and shared devices

All six chapters remain playable without registration. Completion is written to local storage before the celebration. The optional invitation is translated with the selected narration language. Maybe later persists a dismissal; Continue restores the celebration but never automatically opens registration.

Each new game gets a random `run.id`. A run carries only explicit `registrationId`, pending registration ID, acknowledgement and dismissal flags alongside local progress, never participant names or contact details. Starting a new guest game/reset clears identity. Homepage registration offers **Start a new game as this participant** to create an explicit link; merely sharing an anonymous UID or submitting a previous registration does not link a player.

From the final screen, `registrations/{registrationId}` and `completions/{runId}` are saved in one transaction. Existing identical records are reused on retry. Completions store the registration ID, submitter UID, six-chapter count and server timestamp, and cannot be updated, deleted, listed or reassigned by the browser. Rules use `getAfter` to verify the linked registration even when both are created atomically. Achievements describe client-reported game completion, not a server-verified certificate. No verification status is changed.

The registration and run IDs remain stable across retries; local completion survives offline failures. In-session form contents remain in memory, not local storage. If a write response arrives after a new child's game begins, it cannot attach to the new run. Rules have been changed locally only; merge any unrelated deployed rules before deploying.

Run the normal player-flow browser verification against the emulator-connected Vite server with:

```
node scripts/verify-completion-registration.mjs
```

## Verification performed

134 unit/component tests and the production build passed. Real Chrome with Auth/Firestore emulators passed quick play without Firebase requests, an offline submission retry, two students on one UID, a non-student, duplicate-click suppression, exactly three saved records, and an acknowledged transaction retry preserving the original timestamp. Rules assertions passed for schema validation, cross-user reads, unauthenticated access, listing, updates, verification changes and deletion. The initial emulator CLI run completed all assertions but timed out during CLI shutdown; a direct rerun against the running emulator exited successfully. No live-project writes or rule deployments were performed.

Completion revision: Chrome at 1440px/390px passed dialog focus entry/wrapping/Escape/restore, backdrop retention and draft reopening. A reduced 390×450 viewport checked scroll reachability; a physical mobile software keyboard was not tested. Two full six-chapter runs used the supported no-WebGL sorting menu with real Auth/Firestore emulators. Guest skip/reload, register/fail/retry, explicitly linked completion and two children under one UID passed. Additional emulator assertions reject orphan completions, reassignment, invalid schema and cross-user access; a rejected atomic batch leaves no registration.

Final verification (26 November 2026): reran the rules suite, both six-chapter browser flows, all 134 unit/component tests, production build and targeted ESLint checks successfully. The browser run additionally verified Hindi invitation labels and restored focus to the original trigger after an acknowledged achievement save. Screenshots: `test-results/hero-registration-1440.png`, `hero-registration-390.png`, `registration-dialog-1440.png`, and `registration-dialog-390.png`.
