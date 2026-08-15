# Asset Register

## Publication rule

Do not add media to this public repository until this document records its source, creator, license, and permission to redistribute. "Found locally" or "downloaded earlier" is not enough.

The current local asset bundle is intentionally ignored while this work is completed. This avoids accidentally publishing third-party audio, models, textures, logos, or character likenesses.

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
| Audio | Unverified | Record source and license, or replace with original/licensed tracks. |
| Character models and textures | Unverified | Confirm rights for the model, texture, character likeness, and conversion/export. |
| Logos, icons, and thumbnails | Unverified | Record their creator and redistribution permission. |
| Shop models and textures | Unverified | Record source/license or replace. |

## Approved public asset records

| File path | Description | Creator/source | Permission | Redistribution allowed? | Proof location | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| `public/assets/vehicles/freesmart-supervan/supervan-test.obj` and `.mtl` | Purple, red, and white FreeSmart Supervan with modeled seats, steering wheel, pedals, and transparent windows. Exported from the creator's Blender source for the city-driving prototype. | **Anonymous creator.** Source archive supplied directly by its creator as `pencils-freesmart-supervan-bfdia.zip`; archive SHA-256 `fba3873db80e0889d17dfae68effa03d0f47af3c5aa4464a7e0845f7338c241b`. | On 2026-08-14, the creator explicitly gave Objexx full permission to make the exported asset public and requested anonymous attribution. No standalone open-source asset license has been selected. | **Yes, for public inclusion and redistribution through this repository.** Separate commercial use or reuse outside Objexx is not granted by this record. | Creator statement in the 2026-08-14 Objexx development conversation; exported file SHA-256 values: OBJ `e3e055b9c5cffc44fa6855ed32970dab19a5f64eb6b96451312581078f1d55a1`, MTL `142bc5cf4971723118d19f0290097ff56524553d41bb021c6e827a6dae3e7b6e`. | **Approved for publication in Objexx.** The export omits the two missing source textures and uses material colors instead. |

The source Blender scene refers to two missing images, including a filename that appears to reference Depositphotos. Neither image is included or referenced by the published OBJ/MTL export; the export uses material colors instead. The original ZIP and Blender source remain local and unpublished.

Do not publish an asset simply because it has been used locally. When in doubt, replace it with work you made yourself or with an asset that has a clear compatible license.
