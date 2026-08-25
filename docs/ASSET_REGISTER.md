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
| Audio | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |
| Character models and textures | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |
| Logos, icons, and thumbnails | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |
| Shop models and textures | Approved for Objexx | Reconfirm scope before reuse outside Objexx. |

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
