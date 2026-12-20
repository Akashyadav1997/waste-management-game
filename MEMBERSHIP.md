# Verified membership access

The game uses the existing Firebase project (`humas-waste-management`) with Email/Password Authentication and Firestore. Firebase sends verification and reset emails; no Nodemailer, SMTP secret or server mail service is needed. This is administrator-approved membership, not paid billing, automatic renewal or expiring subscriptions.

## Player flow

The original homepage is public. Select **Play Game** to open the membership flow; **Back to home** returns without granting access. Firebase checks begin only after that click. Approved returning members resume their saved run; new members go directly to programme registration.

1. Create an account with email and password (or sign in to an existing account).
2. Open Firebase's verification email and select **I’ve verified my email** in the game. Verification refreshes the ID token before any request can be sent.
3. Select **Send access request**. One immutable request identity is stored at `accessRequests/{firebaseAuthUid}` with `email`, `status: pending`, and server `createdAt`.
4. Wait for administrator approval. Pending, rejected, revoked, invalid and disconnected states do not mount the game. A server-confirmed approval is required, including after reload. Requests are idempotent across tabs/retries.
5. Complete the existing mandatory programme registration, skip the video placeholder, and play. Eligible shop types receive the second chapter as before.

The account email is verified by Authentication. The separate programme registration's legacy `status: unverified` refers to unverified participant contact details; it does not grant membership or mean the account email is unverified. A member may register multiple participants as previously supported. Local progress belongs to the most recently signed-in UID on that browser and is cleared on account changes; old anonymous saves are not adopted. Progress is not synced across devices.

Approved access is observed live. Revocation removes the game and stops its audio. Offline play is disabled because cached approval cannot establish current entitlement. Firestore rules independently enforce verified email, approval and record ownership for registrations/completions. Ordinary clients cannot approve, resubmit rejected requests, list other requests or change request emails. A change of account email requires administrator review of the stored request email.

## Firebase setup before release

These repository changes do not enable providers or deploy rules to the live project.

1. In Firebase Console → Authentication → Sign-in method, enable **Email/Password**. Anonymous sign-in is no longer used by the game. Keep existing anonymous accounts/data until a deliberate migration or retention decision.
2. Configure the verification and password-reset email templates and your production authorized domain in Authentication. Use the default Firebase hosted email action handler. Test real verification/reset delivery with an account you control before release.
3. Ensure the default Firestore database and the existing `VITE_FIREBASE_*` web configuration are set. Do not put service-account or SMTP secrets in Vite variables.
4. Retrieve/review the currently deployed Firestore rules, merge unrelated collection rules, then deploy the tested `firestore.rules`. A deployment replaces the ruleset. Broad overlapping `allow` rules must not override the membership restrictions.

```sh
npx firebase deploy --only firestore:rules --project humas-waste-management
```

5. Deploy the rebuilt game. Provider setup, rules and application release must be coordinated; the old anonymous app cannot write under the new rules.

Firebase's published Spark limits at implementation: verification emails 1,000/day, password-reset emails 150/day, passwordless sign-in emails 5/day. Other quotas and abuse controls also apply. Source: https://firebase.google.com/docs/auth/limits

## Approvals before the admin portal exists

An authorized project administrator can review **Firestore Database → accessRequests** in Firebase Console and change a pending request's `status` to `approved`, adding `reviewedAt` as a timestamp. Use `rejected` to decline or `revoked` to suspend. Preserve its UID, email and createdAt. The game updates without a manual unlock. Requests appear in Firestore; this phase does not send email notifications to administrators or approval emails to players.

The future portal can use Firebase Authentication with a trusted `admin: true` custom claim. Only a privileged Admin SDK environment may assign that claim; never a client or editable user document. Rules allow verified admins to list requests and update only `status` and `reviewedAt`, requiring a server timestamp and one of `approved`, `rejected`, `revoked`. Alternatively, a trusted backend can perform these reviews through Admin SDK and enforce equivalent validation/audit requirements. The portal is not included here.

## Scope of protection

This enforces membership in the supported game UI and protects server data. The game assets and simulation are currently shipped as a static browser bundle. A determined person can download or modify that client; Firestore rules cannot make public JavaScript private or prevent an altered local copy from running. Strong content/paywall protection would additionally require authenticated server delivery or server-authoritative gameplay. Completion records remain client-reported, not proof of server-verified play.

## Verification

```sh
npm test
npm run build
npm run lint
npm run test:registration:rules
npm run verify:browser
```

The rules suite checks unverified/anonymous denial, self-approval denial, request ownership, trusted-admin review, revocation, and registration/completion schemas. The browser suite uses only demo emulators and fictional accounts, verifies the email action, exercises approval/rejection/revocation/sign-out/offline states, then completes both shop variants. No real verification emails or live database writes are made by these tests.

## Troubleshooting after email verification

If the game shows `permission-denied` while checking membership, Authentication has signed the user in, but Firestore has rejected the request. Check the live rules for the default database in `humas-waste-management`. They must include the `accessRequests/{uid}` owner-read and verified-user pending-create rules from this repository; users need to read their own missing request before creating it. Merely verifying email or approving a registration in another collection will not fix a denied read. Review and publish the full membership rules, preserving unrelated rules, then allow propagation and select **Check again**. Never resolve this with blanket public read/write access. If matching rules are already live, also check whether Firestore App Check enforcement has been enabled without configuring the web client.
