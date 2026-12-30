# Asset Register

## Publication rule

Do not add media to this public repository until this document records its source, creator, license, and permission to redistribute. "Found locally" or "downloaded earlier" is not enough.

The currently registered Objexx asset bundle has permission for inclusion and redistribution through Objexx. New media remains unapproved until it receives its own record here.

## Required record for each asset

| Field | What to record |
| --- | --- |
| File path | Final repository path. |
| Description | What appears or plays in the project. |
| Creator/source | Original creator and a stable source URL or original-project record. |
| License | Exact license or written permission. |
| Redistribution allowed? | Yes/no, including commercial and modification terms. |
| Proof location | Link or local evidence that can be checked. |
| Decision | Approved, replace, or keep private. |

## Current state

| Asset group | Status | Required next step |
| --- | --- | --- |
| Original seven audio tracks | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |
| Character models and textures | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |
| Logos, icons, and thumbnails | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |
| Shop models and textures | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |

## 2026-12-29 — Van recovery and cabin

OpenAI Sound generated the tire landing effect for Objexx. The original, its matching continuation and the edited 0.52-second WAV are kept locally in `.verify/build29/audio/`. The runtime uses `public/local-audio/fx/landing.mp3`. License and redistribution review are pending. Keep these files out of Git and the private preview.

The owner’s copy of Jacknjellify’s *BFDIA 5d — It’s a Monster* at 06:06 guided the silver benches, alternating stars and strips. The cabin uses project geometry and canvas lighting. No frames or episode audio were added.

## 2026-12-29 — Electrical impact sound

The short zap for falling streetlights and traffic signals was generated with OpenAI Sound for Objexx. The original WAV, its provenance file and a trimmed 0.83-second WAV are stored locally in `.verify/build26/`. Playback uses `public/local-audio/fx/zap.mp3`. Redistribution permission is pending review. The sound stays out of Git and the private preview.

## 2026-12-29 — Vehicle and tree update

- The owner supplied screenshots and Jacknjellify’s *BFDIA 5d — It’s a Monster* as references for the leg-powered center. See the cabin around 06:36. The panel, crank and character sequence use project geometry, canvas lettering and existing rigs. No episode frames or audio were added.
- The short van now reuses the letter shapes from RedUnLuckyBlockOSC’s credited Supervan mesh. Both rear hatch interiors follow that mesh.
- The tree impact is a new OpenAI Sound effect. The original and trimmed WAVs are stored privately under `.verify/build25/`. The game uses `public/local-audio/fx/bonk.mp3`. Keep it local pending review of redistribution terms. No additional music was added.

## 2026-12-29 — Local sound effects and visual references

- **Driving and swimming effects.** Generated with OpenAI Sound at the owner’s request. WAV originals are in `.verify/sound22/`. The game uses `motor.mp3`, `brakes.mp3`, `horn.mp3`, `swim.mp3`, `dive.mp3` and `splash.mp3` under `public/local-audio/fx/`. Keep local pending redistribution review. Git and the private preview exclude them. Ordinary builds copy them into `dist/local-audio/fx/`.
- **Pink FreeSmart Van.** `src/freesmart-paint.js` adapts the existing Supervan model credited below to RedUnLuckyBlockOSC. The owner supplied the side view for the proportions, colors and canvas lettering. The original model files are unchanged. Check modification and attribution terms before sharing this variant.
- **French Bakery.** `src/yoyle-bakery.js` uses project geometry and canvas artwork based on the owner’s copy of *BFDIA 13 — Well, Look Who It Is!* at 05:14.75. The reference image and episode are excluded.
- **Van cabins and plazas.** Project-built Three.js geometry and procedural signs. The owner’s copy of *BFDIA 6 — Well Rested* guided the Supervan’s star panels, seat colors and console. The pink cabin uses a smaller original layout. The windows sample the in-game street. No episode frames are used as textures. The radio uses existing game music and includes the local track only when enabled by the existing build settings.
- **Museum flashback.** The owner approved Pen and Marker take 3 and Liy take 1 for local play. The three clips combine the project’s animated character models with footage and audio from the owner’s copy of Jacknjellify’s *IDFB 1 — Welcome Back* at 05:56.29–06:04.37. `public/local-scenes/{pen,marker,liy}.mp4` are local-only and copied into ordinary builds. Git and the private preview omit them. No redistribution license has been established.

## 2026-12-29 — Local Yoyle City music

The owner supplied `mj.mp3` for Yoyle City on 2026-12-29. Its creator, license and redistribution terms are unconfirmed. Keep the track local. The game copy in `public/local-audio/mj.mp3` has its ID3 tags removed and the same audio packets as the supplied file. This file is ignored by Git and excluded from the private preview. The ordinary local build copies it into `dist/local-audio/`, so keep that build local too.

## 2026-12-29 local city and credits update

- **Map and source textures.** Cary Huang (carykh), [yoyleCityWords](https://github.com/carykh/yoyleCityWords/tree/b1e9a8f714c23cb143880a430543bf627146731e), copyright 2016, [MIT license](../licenses/yoyleCityWords-LICENSE.txt). The license permits adaptation, redistribution and commercial use with its notice. The Games page includes the notice and a link to the PDE. `scripts/import-yoyle.mjs` uses the sketch and its mask to produce ignored `public/assets/yoyle/city.bin`. It packs 240 begin/end PNGs, four road images, the flag and window into ignored `public/assets/yoyle/textures.json` without image metadata. Approved with the MIT notice. Processing core 2.2.1 is a local build tool and stays outside the browser bundle.
- **Games thumbnails.** `public/assets/objexx-city.png` and `public/assets/yoyle/yoyle-city.png` are direct captures from the project's Three.js renderer, without UI, personal information or generated image artwork. The first shows the already approved van, the second uses the MIT map materials described above. Approved for Objexx under the same terms as their sources. No separate third-party reuse rights are asserted.
- **Model and icon credits.** At the owner’s request on 2026-12-29 the local Games page lists [MKEL1am](https://sketchfab.com/MKEL1am) for Pen, [CarmeloAnimates](https://sketchfab.com/CarmeloAnimates) for Marker, [Pokych Adams](https://sketchfab.com/Pokych_Adams) for Liy and [RedUnLuckyBlockOSC](https://sketchfab.com/RedLuckyBlockOSC) for the Supervan. These are owner-supplied credits. The model files are unchanged. The revised `public/assets/liy/liy-icon.svg` is project vector artwork based on the local model and existing icon family, for use in Objexx. The original permission records below still apply. Reconcile the earlier request for anonymous Supervan attribution before sharing a build with these credits externally.
- **Blueberry model.** [Pokych Adams](https://sketchfab.com/Pokych_Adams) created the model in `public/assets/blueberry/model.obj` according to the project owner. On 2026-12-29 the owner requested this credit in the project records while keeping the surprise encounter out of the Games list. The original permission record below still applies.
- **Museum and landmarks.** Project geometry and canvas drawing code based on owner-provided references. The screenshots and local copies of IDFB 1, BFDIA 6 and BFDIA 13 were visual references. No episode media is committed to Git. The optional local flashback is documented above. The MIT sketch license does not establish rights to the series.

## Approved public asset records

| File path | Description | Creator/source | Permission | Redistribution allowed? | Proof location | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| `public/assets/audio/*.mp3` | Seven music and jingle tracks used by pages, worlds, the shop, and a comment interaction. | **Anonymous.** No public identifying attribution requested. | Written permission confirmed on 2026-08-25 to retain and redistribute the supplied files through Objexx. No standalone open-source audio license has been selected. | **Yes, through Objexx.** Separate reuse outside Objexx is not granted by this record. | 2026-08-25 Objexx development conversation; identifying details intentionally omitted. | **Approved for publication and private-preview use in Objexx.** |
| `public/assets/pen/*`, `public/assets/marker/*`, `public/assets/liy/*`, and `public/assets/blueberry/*` | Character models, materials, textures, icons, and the Blueberry image used by the game and profile UI. | **Anonymous.** No public identifying attribution requested. | Written permission confirmed on 2026-08-25 to retain and redistribute the supplied files and their character presentation through Objexx. No standalone open-source asset license has been selected. | **Yes, through Objexx.** Separate reuse outside Objexx is not granted by this record. | 2026-08-25 Objexx development conversation; identifying details intentionally omitted. | **Approved for publication and private-preview use in Objexx.** |
| `public/assets/objexx-builder-logo.png`, `public/assets/objexx-logo.png`, `public/assets/pen-logo.svg`, `public/assets/test-place-thumbnail.svg`, and `public/assets/city-place-thumbnail.svg` | Objexx logos, navigation art, and place thumbnails. | **Anonymous.** No public identifying attribution requested. | Written permission confirmed on 2026-08-25 to retain and redistribute the supplied files through Objexx. No standalone open-source asset license has been selected. | **Yes, through Objexx.** Separate reuse outside Objexx is not granted by this record. | 2026-08-25 Objexx development conversation; identifying details intentionally omitted. | **Approved for publication and private-preview use in Objexx.** |
| `public/assets/shop/sword/*` | Sword model, material, and five texture maps used by the shop and equipped-gear flow. | **Anonymous.** No public identifying attribution requested. | Written permission confirmed on 2026-08-25 to retain and redistribute the supplied files through Objexx. No standalone open-source asset license has been selected. | **Yes, through Objexx.** Separate reuse outside Objexx is not granted by this record. | 2026-08-25 Objexx development conversation; identifying details intentionally omitted. | **Approved for publication and private-preview use in Objexx.** |
| `public/assets/vehicles/freesmart-supervan/supervan-test.obj` and `.mtl` | Purple, red, and white FreeSmart Supervan with modeled seats, steering wheel, pedals, and transparent windows. Exported from the creator's Blender source for the city-driving prototype. | **Anonymous creator.** Source archive supplied directly by its creator as `pencils-freesmart-supervan-bfdia.zip`; archive SHA-256 `fba3873db80e0889d17dfae68effa03d0f47af3c5aa4464a7e0845f7338c241b`. | On 2026-08-14, the creator explicitly gave Objexx full permission to make the exported asset public and requested anonymous attribution. No standalone open-source asset license has been selected. | **Yes, for public inclusion and redistribution through this repository.** Separate commercial use or reuse outside Objexx is not granted by this record. | Creator statement in the 2026-08-14 Objexx development conversation; exported file SHA-256 values: OBJ `e3e055b9c5cffc44fa6855ed32970dab19a5f64eb6b96451312581078f1d55a1`, MTL `142bc5cf4971723118d19f0290097ff56524553d41bb021c6e827a6dae3e7b6e`. | **Approved for publication in Objexx.** The export omits the two missing source textures and uses material colors instead. |

The source Blender scene refers to two missing images, including a filename that appears to reference Depositphotos. Neither image is included or referenced by the published OBJ/MTL export; the export uses material colors instead. The original ZIP and Blender source remain local and unpublished.

Before the 2026-08-25 bundle was tracked, ID3 containers and PNG text/EXIF chunks were removed to prevent embedded identifying attribution or local metadata from entering Git. The audio/image payloads were not re-encoded.

Do not publish a new asset simply because it has been used locally. When in doubt, keep it private until an anonymous or attributed permission record is complete.
