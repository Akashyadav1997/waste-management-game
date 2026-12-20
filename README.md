> Access now requires a verified email account and administrator approval. See [MEMBERSHIP.md](MEMBERSHIP.md) for Firebase setup, manual approvals and release steps.

# Waste Management Game

A playable 3D educational browser game for children around ages 7-12. Everyone starts with the original 3D kitchen chapter. Salon, beauty parlour and confectionery shopkeepers get a second 3D chapter matched to their shop.

## Setup

```bash
npm install
npm run dev
```

Useful checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run verify:browser # Starts local Firebase emulators and a dedicated demo Vite server on port 5174
node scripts/preview-waste.mjs # Close-up model review; requires the Vite dev server
```

## Current learning paths

Maintenance mode has been removed. The app opens directly, regardless of any old `VITE_MAINTENANCE_MODE` environment value.

Everyone must complete the existing “Join the programme” form before playing. A successful save automatically opens the introduction-video placeholder, and skipping it starts Chapter 1 directly. One cascading “Profession or type of shop” menu captures both choices. Shopkeeper opens a shop-type submenu alongside the profession list on desktop; mobile shows the shop list with a Back button. Hover, click, touch, arrow keys, typeahead and Escape are supported. Returning registered participants can continue their saved run. Old guest saves must register before playing. Chapter 1 is unchanged. Only salon/beauty parlour and confectionery registrations proceed to Chapter 2 after finishing Chapter 1. There is no chapter-selection screen; Continue resumes the first unfinished chapter and the completion screen can replay the adventure. Other chapters are disabled, including when loading old saves. Every chapter entry and replay shows the video-unavailable modal before gameplay.

Chapter 2 uses all 90 entries from “Sample Salon Beauty parlours” and all 32 entries from “Confectionery item” in the supplied workbook. Original Three.js salon and confectionery interiors contain loose 3D objects on a continuous counter, tapered rectangular dustbins with hollow interiors, raised hinged lids, handles and wheels, furniture, soft shadows and selection lift animations. Projected HTML labels preserve drag/drop, keyboard and tap sorting. Jyoti’s compact guide includes item handling details. A loose-item SVG fallback supports devices without WebGL. The renderer runs on demand with capped pixel density and the existing low-quality and reduced-motion settings. Hindi/English browser-voice narration covers scene entry, all 122 items, selection, feedback and completion; captions and Listen again remain available. Existing effects/voice/volume settings apply. The Music toggle enables a quiet local Web Audio phrase for each shop, and global mute or leaving the scene stops it. Its black sanitary and separate e-waste collection points follow that workbook; the kitchen's original bins are unchanged. Profile saves contain only profession and subtype, never registration contact fields.

Registration completion records now store one or two chapters. Deploy the updated `firestore.rules` with the application before using achievement saving in production.

## Controls

- Mouse or touch: drag an item toward a destination, or tap an item and then tap a destination.
- Keyboard and screen readers: use the item and destination buttons in the right-side controls.
- Settings: sound, narration, reduced motion and lower graphics.
- Gameplay dialogue: chapter intros appear in a centered card; in-play instructions appear in a compact bottom dialogue. The optional Sort menu provides accessible item and destination controls.
- Progress is saved in local storage. Reset progress is available from the top bar and title/settings flow.

## Architecture

- `src/data/wasteItems.ts`: typed item catalog with category, model kind, hints, explanations, handling instructions and chapter availability.
- `src/data/bins.ts`: canonical four-bin names, colors and category rules.
- `src/data/chapters.ts`: story chapter configuration.
- `src/game/rounds.ts`: chapter-sized rounds shared by the scene, accessible controls and state validation.
- `src/components/three/OrganicWasteShapes.tsx`: folded banana skin, broad vegetable peels and clean / crumpled tissues.
- `src/components/three/CatalogueShapes.tsx`: distinct procedural props and locally rendered packaging labels.
- `src/game/rules.ts`: classification and validation rules.
- `src/game/audio.ts`: replaceable local audio controller for effects, browser narration and optional ambience.
- `src/game/progression.ts`: unlock and duplicate-scoring helpers.
- `src/state/storage.ts`: versioned local-storage parsing and recovery.
- `src/state/gameStore.ts`: Zustand game state.
- `src/components/three/GameScene.tsx`: procedural Three.js/R3F scene, Jyoti, bins and draggable items.
- `src/components`: accessible HTML screens, HUD, settings and controls.

## Expanded curriculum

The original six-chapter catalogue is retained as archived data. Only the kitchen and the selected shop variant are playable. [WASTE_CATALOGUE.md](WASTE_CATALOGUE.md) describes the archived curriculum; `src/data/shop/items.json` contains the workbook-derived shop catalogue.

`npm run verify:browser # Starts local Firebase emulators and a dedicated demo Vite server on port 5174` uses the catalogue to complete every item on desktop, mobile and in the no-WebGL fallback. Run the local server first.

## Classification Assumptions

The game follows the supplied four-bin project matrix, with supporting Indian source-segregation references from CPCB/PIB:

- https://www.swm.cpcb.gov.in/
- https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219676&lang=1&reg=3

The canonical project colors are vivid green (`#178A45`) for wet waste, vivid blue (`#1D4ED8`) for dry waste, yellow (`#FFFF00`) for sanitary waste and red (`#FF0000`) for hazardous household waste. Every bin also has a written label and symbol so sorting never depends on color alone.

“Rinse clean” and “Wrap safely” are item preparation requirements, not extra bins. The game does not teach that every dry item is recyclable. Empty packaging is treated as dry waste according to the supplied matrix while explaining that it must never enter drains.

## Asset Credits

Kitchen furniture, characters, bins and waste items are original geometry and canvas textures built in this project. See `ASSETS.md` for the checklist, reviewed CC0 sources that were not bundled, and the remaining character gap. The title illustration is `public/assets/landing-hero.jpg`. Shop geometry is authored locally in `ShopScene.tsx` and `ShopModels.tsx`; no external model downloads are required. Run `npx firebase emulators:exec --only auth,firestore --project demo-jyoti "node scripts/preview-shop-3d.mjs"` for local desktop/mobile visual checks.

## Known Limitations

- Browser text-to-speech quality depends on the user's browser and installed voices.
- The first production bundle includes a separate Three.js chunk, but the game does not yet lazy-load chapters individually.
- `test-results/` contains local browser verification screenshots after `npm run verify:browser # Starts local Firebase emulators and a dedicated demo Vite server on port 5174`.
- Character art is original stylised geometry. It has faces, hair, clothing and hands, but it is not a sculpted film-quality GLB. Blender is not available in this workspace, and the reviewed CC0 character packs are low-poly rather than the smooth animated style of the title image.

## Chapter 1 narration

English and Hindi draft captions, priority-aware recorded playback, and a local ElevenLabs Multilingual v2 generator are available. Start with the [five bilingual sample scripts](narration/CHAPTER_1_REVIEW.md) and follow the [review and generation guide](narration/README.md). Audio generation is gated on script approval and sample listening review. Credentials stay in the ignored `.env.narration.local`; browser speech is an opt-in fallback in Settings.
