# Chapter 1 recorded narration

The draft and five bilingual sample lines are in [CHAPTER_1_REVIEW.md](CHAPTER_1_REVIEW.md). Nothing has been approved or generated. The game can show the draft captions now; recordings will become available as they are generated. All six chapters now have bilingual introductions, instructions and completion lines in `src/game/chapterDialogue.ts`. Item selection and drop feedback in all six chapters now use direct bilingual browser speech, independently of the optional recording-fallback setting. No prerecorded audio files are currently present in this checkout.

## Files

- `src/data/narration/chapter1.json`: stable dialogue IDs, English/Hindi text, five sample IDs, model and initial voice settings. This is the source for both captions and generation. Keep IDs stable when revising a line.
- `narration/approvals.json`: approved **exact text**, separately per language, and fingerprints of reviewed sample recordings. It starts empty. A text edit requires renewed approval.
- `.env.narration.local`: ignored, local-only credentials. A blank file is prepared if none exists. Never commit it or put credentials in `src`, `public`, a `VITE_` variable, or chat.
- `public/audio/narration/en/<dialogue-id>.mp3` and `hi/<dialogue-id>.mp3`: generated recordings. The companion `.mp3.json` files contain non-secret generation metadata. Commit reviewed audio with the project to deploy it.

## Review and generate

Requires Node 18.17+ (the existing local Node 18.20 supports the script). No new library is required.

1. Review the five sample scripts in both languages. Edit the source JSON if necessary. After explicit approval, copy each approved line's exact text into `approvedDialogue.en[dialogueId]` or `approvedDialogue.hi[dialogueId]` in `narration/approvals.json`. Unreviewed lines stay absent. The review Markdown is a readable snapshot; keep it in sync if you edit the JSON.
2. Fill in `.env.narration.local` locally, using `.env.narration.example` as the template. Set `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID_EN`, and `ELEVENLABS_VOICE_ID_HI`. Choose a soft, conversational voice suitable for each language. Use the same multilingual voice ID if it sounds natural in both; otherwise choose separate voices. This does not clone anyone's voice.
3. Preview the plan (no key read and no requests):

   ```sh
   npm run narration:generate -- --scope samples --dry-run
   ```

4. Generate only the approved samples (five per language):

   ```sh
   npm run narration:generate -- --scope samples
   ```

   Add `--language en` or `--language hi` to work on one language at a time. Generation uses `eleven_multilingual_v2` and MP3 at 44.1 kHz / 128 kbps. The model detects language from the actual text; `language_code` is not supported by Multilingual v2. See the [ElevenLabs API reference](https://elevenlabs.io/docs/api-reference/text-to-speech/convert).

5. Listen to all five files per language. Check softness, sentence breaks, pronunciation of Jyoti/ज्योति, Hindi fluency, pacing, and consistent loudness. Use the local game for context, or open the MP3s directly. After the user approves the recordings, obtain their fingerprints:

   ```sh
   npm run narration:generate -- --sample-review
   ```

   Copy the approved fingerprint into `sampleReviews.en` / `sampleReviews.hi` in `narration/approvals.json`. Fingerprints cover all five audio files and their text. Changing a sample invalidates its listening approval. Do not enter a fingerprint until the recordings have actually been reviewed.

6. Review and approve the remaining chapter text by copying the exact approved lines into `approvedDialogue`. Then:

   ```sh
   npm run narration:generate -- --scope chapter --dry-run
   npm run narration:generate -- --scope chapter
   ```

   The script refuses full-chapter generation until the selected languages' sample recordings have been approved. It requires the voice IDs and settings to match the reviewed samples, and reuses existing nonempty audio, including the five samples. It checks recorded text metadata when reusing files; changed text needs explicit regeneration. Reusing every file requires no key. It never regenerates automatically or automatically retries a paid request.

To deliberately replace a take:

```sh
npm run narration:generate -- --scope samples --language hi --ids ch1.intro.welcome --regenerate
```

For a non-sample line use `--scope chapter --ids ch1.item.banana-peel.hint --language hi --regenerate`. To change voices/settings across the chapter, first regenerate and review the samples, then explicitly regenerate non-sample IDs. An unrestricted `--scope chapter --regenerate` is rejected because it would replace approved samples during the full-chapter run.

Failed HTTP responses never replace existing audio. Audio is written via a temporary file and renamed after a complete response. Provider response bodies and API keys are never logged. Requests go directly from this local Node script to ElevenLabs; there is no browser API integration. If a request fails after the provider has processed it, rerunning may incur a new generation charge; there are no automatic retries.

## Playback behaviour

- One narration owner controls both recorded audio and optional browser speech.
- Every item selection and drop replaces the previous narration immediately. There is no pending gameplay queue. Generation tokens invalidate old loading promises, event handlers and voice waits.
- Selection names the item and correct destination; a correct drop gives a short confirmation, and a retry names the item and its correct bin. Final chapter completion still replaces the final result.
- `src/game/itemNarration.ts` builds these lines from game item and bin data. All 76 items have Hindi nominative and oblique spoken names; oblique forms handle singular/plural grammar before को.
- Item lines use primary browser speech (not the old Chapter 1 shared clips), preserving the exact saved Hindi voice identity. If that voice is unavailable, the player waits and then retains captions rather than substituting another voice.
- `HINDI_PACE` in `src/game/narration.ts` is the single pace multiplier: 0.93 relative to the previous rate. Browser Hindi uses 0.94 × 0.93, pitch 1; Hindi recordings use playbackRate 0.93 with preservesPitch. English voice preferences and pace are unchanged.
- Explicit replay, hint, next intro, chapter completion and navigation can replace the current take.
- The top-bar English/हिन्दी choice is saved with settings. A switch immediately cancels audio, fallback speech and queued results; playing item narration stays stopped until the next action; intros/completion may speak their new-language line.
- Captions do not depend on audio success. Loading errors, autoplay rejection or an eight-second loading timeout leave readable text and a replay control.
- Mute and Stop cancel narration immediately. Browser fallback is off by default; enable **Browser voice fallback** in Settings to use a matching device voice when a recording fails. The player waits up to three seconds for voiceschanged when a matching voice is not yet loaded. Stop, mute and language changes cancel that wait. If no suitable voice arrives, captions remain available.
- New Game preserves language and sound preferences; Reset Progress restores defaults.

## Verification

```sh
npm test
npm run test:narration-generator
npm run build
# With the local Vite server running:
node scripts/verify-item-narration.mjs
```

Generator tests use mocked responses and temporary files. They do not read local credentials, call ElevenLabs, or write sample recordings into the project. Voice quality itself must be assessed after approved samples are generated; automated checks cannot establish whether the voice sounds human.


## Local audio diagnostics and listening check

Development builds log `[game audio]` messages for recording errors, available voices, speech start/errors, and effects context state/resume failures. Production builds do not emit these diagnostics. Missing recordings are expected until generation; with Browser voice fallback enabled, their failure should be followed by voice availability and speech started messages.

Run `node scripts/verify-local-audio.mjs` against localhost:5174 (or set PLAYWRIGHT_BASE_URL). This uses an isolated Chrome context, preserves your saved data, and exercises actual browser APIs. Browser start/end events do not establish that sound was heard from the speakers.

To listen in Safari and Chrome separately:

1. Reload the local page. Do not reset progress. Open Chapter 1 using Play or Replay.
2. For effects alone, temporarily turn Narration off, turn Sound effects on and set Effects volume above zero. Enter the sorting round and select an item; expect a short tone. The console should report the effects context as running. Restore your original settings after the test.
3. For speech alone, turn Sound effects off, enable Narration and Browser voice fallback, set Narration volume above zero, select English, then click Replay narration (or Replay during sorting). Wait for the voice-loading period. Expect speech started, or a specific warning explaining failure.
4. Select हिन्दी and click Replay. If a Hindi voice exists, expect Hindi speech. Otherwise, after three seconds the caption remains and a no suitable voice warning appears.
5. While speech is loading or playing, switch language or press Stop. The previous take must not return. Restore your preferred settings afterwards.

## Browser-specific Hindi voice selection

On the landing page, open **Hindi voice and listening test**. Select the voice that works in your browser (for example Google हिन्दी in Chrome or Lekha in Safari). This now saves only `hindiVoice.voiceURI` and `hindiVoice.language` in the existing local preferences, alongside the unchanged narration language and progress. The direct test, Preview, welcome and all Hindi browser fallback resolve the same saved identity against current voices. An unavailable saved voice is not silently replaced; choose another available voice or select Automatic explicitly. Chrome and Safari retain their own site preferences.

The development `speech submitted` log immediately before `speak()` includes JSON-stringified full text, voice URI/name/language, utterance language, rate and pitch. The automated `scripts/verify-voice-preference.mjs` check uses mocked voice objects to verify routing and persistence, not audible voice quality.

## Item narration verification (current revision)

- `npm test -- --silent`: item coverage and category destinations for all six chapters; interruption, cancellation, language/mute, delayed voices and stale clip callbacks/rejected promises.
- `PLAYWRIGHT_BASE_URL=http://localhost:5176 node scripts/verify-item-narration.mjs`: isolated Chrome contexts, all six chapters in both languages. Uses simulated audio APIs for deterministic rapid-action/slow-load checks and a separate real-speech start probe. Use a fresh dev-server process: dynamic test imports must share the app's Vite module instances.
- No English or Hindi recording set was generated or replaced. No listening-based voice-quality assessment was performed. The real Chrome probe reached playing for English and Hindi (Lekha available in its isolated profile). User-saved preferences are not changed by tests.
- Safari is installed, but WebDriver session creation reports that Allow remote automation is disabled. Safari playback and listening remain unverified.
- Narration changes do not restart ambience; narration cancellation does not stop unrelated effect nodes.

## Modal localisation and English narrator revision

The original bug was explicit English language/text in the Chapter 2–6 modal helpers, plus a Chapter-1-only Hindi UI flag. Modal labels, chapter titles and speech now resolve from the same current language. Chapter 1 Hindi retains its existing catalogue IDs and recording-first path, with the saved Hindi voice as fallback even when the optional generic fallback setting is off. New Hindi chapter lines use that same voice directly. No Hindi voice, pace or recording text was changed.

English homepage Preview, chapter intros/instructions/completion, hints, item selection, correct/retry feedback and final celebration use primary browser speech. `src/game/englishVoice.ts` owns the independent English settings (rate 0.9, pitch 1) and stable preference order: Samantha first, then supported alternatives on other devices. No recordings exist in this checkout, and local ElevenLabs credentials/voice IDs are unset. Natural English clip generation requires `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID_EN`, followed by sample review; no new voice set was generated or claimed to be reviewed.

The three buttons under Settings → Listen to the English narrator use the exact implemented chapter introduction, bottle selection and bottle retry lines. They are also available at `/?voiceSamples=en#english-narrator-samples`. They respect mute and do not modify Hindi preferences. These are browser-playable examples, not exported MP3s.

`node scripts/verify-modal-narration.mjs` runs on a fresh local server (default port 5178). It uses normal Play, Next, Replay, sorting and Continue buttons to finish all six chapters in Hindi, including the Chapter 1 → Chapter 2 transition and reloaded Chapter 2. Deterministic speech/clip doubles verify language switches, cancelled callbacks, mute and absence of English clip requests. A separate real Chrome context plays the three English examples; all reached playing with Samantha. No sample was assessed by listening. Pronunciation of Jyoti and subjective warmth remain for user review.

There is no separate round-transition modal in the current game: rounds advance inline. Existing nonmodal navigation and chapter selection remain outside the modal UI translation scope.

Safari recheck for the modal revision: WebDriver session creation timed out while finding/launching a compatible Safari instance. Safari remains unverified; the earlier disabled-automation result does not describe this latest attempt.

## Missing-recording regression investigation

Before editing the implementation, native Chrome at localhost:5174 was instrumented without audio mocks or autoplay-policy overrides. English preview, automatic Chapter 1 intro, Replay, Next and item selection all started, advanced and ended. Hindi speech also played, but each recording-first modal attempted an absent MP3: `audio/narration/hi/ch1.intro.welcome.mp3` (and the bins/instruction IDs). The response was HTTP 200/206, `text/html`, 1130 bytes beginning with `<!doctype html>`, not decodable MP3. Chrome raised media error 4: `PipelineStatus::DEMUXER_ERROR_COULD_NOT_OPEN: FFmpegDemuxer: open context failed`. Selected-language browser fallback recovered in that test profile. Sustained English/Hindi unavailable speech from the reported user tab was not reproduced. Existing saved preferences in the user's Chrome profile were not accessed or changed.

`src/game/recordings.ts` now inventories actual public MP3 files through Vite. Recording-first lines without a file reach browser speech synchronously, including on a real Replay click, rather than going through an asynchronous HTML decode failure. Installed recordings retain their public URL, pitch preservation and Hindi pace. Browser `not-allowed` speech failures now report a Replay-required state rather than claiming that audio is unavailable. Other current-request failures remain unavailable; obsolete callbacks remain generation-guarded.

Git history does not establish a specific regression commit: the bilingual narration and modal-localisation modules are untracked local edits, and the staging area was empty. HEAD (`822ccd1`) uses the older direct browser speech implementation. No existing edits, Hindi voice preference, recording, speed or English voice settings were reverted.

`node scripts/verify-real-narration.mjs` exercises the actual WebGL game and visible sorting controls with native Chrome speech. Environment variables `PLAYWRIGHT_BASE_URL`, `REPORT_LABEL` and `HEADED=1` select the dev/production server, report name and visible browser. It checks English and Hindi preview, automatic intro, real Replay (through completion), immediate Next→Replay, repeated Replay, item selection, full Hindi Chapter 1 completion into Chapter 2 before item selection, language switching and mute. It observes native start/boundary/end events and rejects stale starts. No speech was assessed by listening.

Evidence lives in `test-results/real-narration-before.json`, `real-narration-dev.json` and `real-narration-production.json`. Tests use isolated preferences: Samantha for English, Lekha for Hindi, matching this machine's available voices, not a substitute written into the user's saved preferences.

## Visible narration diagnostics

`NarrationStatus` distinguishes narration mute/zero volume from effects mute. Chapter selection now exposes an explicit Enable narration control when narration is disabled, even if effects keep the speaker icon enabled. Gameplay and Settings expose the current voice and original failure reason: voice-missing, speech-error plus the browser error code, start-timeout, unsupported speech, or disabled generic fallback. No automatic voice substitution is performed. This is diagnostic support, not evidence that the user's Google Hindi provider has recovered. Unit tests simulate missing Google Hindi and a network error; those simulations must not be reported as errors observed in the user's browser.
