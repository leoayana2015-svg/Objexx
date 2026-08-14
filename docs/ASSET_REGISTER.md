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

## Local private asset records

| File path | Description | Creator/source | License | Redistribution allowed? | Proof location | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| `public/assets/vehicles/freesmart-supervan/supervan-test.obj` and `.mtl` | Purple, red, and white FreeSmart Supervan with modeled seats, steering wheel, pedals, and transparent windows. Exported from the supplied Blender file for the local city-driving prototype. | Creator unknown. User supplied `/home/leo/Downloads/pencils-freesmart-supervan-bfdia.zip`; archive SHA-256 `fba3873db80e0889d17dfae68effa03d0f47af3c5aa4464a7e0845f7338c241b`. | No license or permission record was included. | No evidence of redistribution permission. | Local ZIP and Blender scene audit performed 2026-08-14. The archive contains only the `.blend` file and an unused JPEG; it has no README, attribution, or license metadata. | **Keep private.** These files remain under the ignored `public/assets/` boundary and must not be committed or published. |

The source Blender scene also refers to two missing images, including a filename that appears to reference Depositphotos. The OBJ/MTL export intentionally uses material colors without those missing textures. Before publication, replace the model with an original or clearly licensed vehicle, or record verifiable permission for the model, likeness, and all source materials.

Do not publish an asset simply because it has been used locally. When in doubt, replace it with work you made yourself or with an asset that has a clear compatible license.
