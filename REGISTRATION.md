# Programme registration

Open **Join the programme** in the homepage hero. On desktop it sits opposite the South Delhi goal; on mobile it follows Play/Continue. It opens a shared, scrollable modal form. Escape or Close returns focus to its trigger; backdrop taps do not close it. In-session drafts survive closing. Only verified, administrator-approved members can reach this form; see [MEMBERSHIP.md](MEMBERSHIP.md). Student names and school names use manual entry until a school list/private roster is supplied. The form does not publish names. The signed-in member UID identifies the submitter, not the participant; a member can create multiple participant registrations.

The supplied web config is in ignored `.env.local`. `.env.example` lists the variable names. Restart Vite after changing them. Analytics is not initialized. Enable **Authentication → Sign-in method → Email/Password** and create the Firestore database in `humas-waste-management` before live submissions.

Each submission gets a random UUID, retained with its immutable payload for retries during the open form. A transaction checks the ID and creates an unverified record with `submitterUid` and `createdAt: serverTimestamp()`. An acknowledged existing identical record counts as a successful retry. No browser updates/deletes/listing are allowed. A successful new registration starts a fresh participant run. Closing/reloading the page abandons the in-memory attempt; do not reload to retry an uncertain write. Use the Retry button.

## Local checks

Java 17+ is needed for the pinned emulator CLI.

```
npm run test:registration:rules
npm test
npm run build
```

For the current complete browser flow, run `npm run verify:browser`. It starts demo emulators and its own Vite server.

The emulator flag always uses `demo-jyoti`, never the production project. Use only fictional details. To see saved records locally, use the emulator REST endpoint `http://127.0.0.1:8080/v1/projects/demo-jyoti/databases/(default)/documents/registrations` from a local development tool with the emulator-only header `Authorization: Bearer owner`. Never use this test header for production. In production, an authorised project administrator can inspect **Firestore Database → Data → registrations** in Firebase Console. Confirm `status: unverified`, a submitter UID and server timestamp. The app announces success only after the transaction completes; programme registration itself does not send email/SMS. Account verification is handled separately by Firebase Authentication.

## Rules deployment (review first)

No pre-existing Firebase config/rules were present in this checkout. Deployed rules have NOT been fetched or replaced. Before deploying, copy any existing rules for unrelated collections from Firebase Console into `firestore.rules` and test the merged file. Overlapping wildcard `allow` rules can bypass the registration restrictions and must be reviewed. Deploying a file replaces the database's ruleset; it is not a patch.

After merging and testing, the exact deployment command is:

```
npx firebase deploy --only firestore:rules --project humas-waste-management
```

No rules or fictional registrations are deployed by the emulator tests.

## Completed runs and shared devices

Registration is mandatory before any chapter can be played. Successful registration opens an introduction-video placeholder and skipping it starts the kitchen chapter directly. No chapter-selection page appears. A single cascading “Profession or type of shop” menu determines chapter availability. Shopkeeper opens its own shop-type submenu; on mobile this has a Back button. Choosing a shop stores `profession: Shopkeeper` and its subtype; switching back to another profession clears the subtype. Old guest saves cannot bypass this gate. Completion is written to local storage before the celebration; saving that achievement to the existing registration remains a separate action.

Each successfully registered participant gets a new random `run.id` linked to the saved `registrationId`. Local progress contains only profession/subtype, IDs, introduction acknowledgement and achievement flags, never participant names or contact details. Starting the form does not discard an existing saved run; submitting a new participant successfully starts a fresh run. Cancelling the form returns home. Returning registered players use Continue. The introduction gate survives a reload.

From the final screen, `registrations/{registrationId}` and `completions/{runId}` are saved in one transaction. Existing identical records are reused on retry. Completions store the registration ID, submitter UID, one- or two-chapter count and server timestamp, and cannot be updated, deleted, listed or reassigned by the browser. Rules use `getAfter` to verify the linked registration even when both are created atomically. Achievements describe client-reported game completion, not a server-verified certificate. No verification status is changed.

The registration and run IDs remain stable across retries; local completion survives offline failures. In-session form contents remain in memory, not local storage. If a write response arrives after a new child's game begins, it cannot attach to the new run. Rules have been changed locally only; merge any unrelated deployed rules before deploying.

See [MEMBERSHIP.md](MEMBERSHIP.md) for access setup, approval records, current test commands and the limits of static-client protection. Older `verify-registration.mjs` and `verify-completion-registration.mjs` scripts describe the legacy anonymous flow; use `npm run verify:browser` for the supported flow.
