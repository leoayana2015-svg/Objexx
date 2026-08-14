# Work Log

Use newest-first entries. Keep each entry short enough to scan, but specific enough that a new agent can continue safely.

## 2026-08-14 — Add a local drivable city van

- **Changed:** Added the supplied FreeSmart Supervan to Objexx City as an ignored local OBJ/MTL asset. Players can approach the driver door, press F (or controller X) to enter, remain visibly posed on a driver-seat anchor, drive with the normal movement axes, collide using the van's oriented footprint, and exit at the first clear point around the van. Also corrected the city spawn camera so it no longer starts inside the Gear Shop wall.
- **Why:** Give city players a vehicle they can enter and drive while preserving the selected Pen, Marker, or Liy model inside the cabin.
- **Validation:** `npm run build` passed on 2026-08-14 with the existing large-bundle warning. Browser checks loaded the parked van without a Vite overlay or page error; verified enter/seat alignment (`driverSeatDistance: 0`) for Pen, Marker, and Liy; moved and steered the van; and verified exit stops the van and places the player beside it. Browser console output contained autoplay notices and existing missing character-texture warnings only. A physical controller was not available for a hardware check.
- **Learned:** The archive has no license/attribution record and refers to missing external textures, so its exported 155k-triangle model must remain private and ignored. Vehicle multiplayer state is not part of this slice.
- **Next:** Replace or approve and optimize the van model before publication; then consider multiplayer vehicle synchronization as a separate task.

## 2026-08-05 — Public project foundation

- **Changed:** Added Git ignore rules, a public README, agent instructions, project status, architecture, workflow, testing, security, decision, and asset-register documentation.
- **Why:** Establish a safe, beginner-friendly development record before publishing the project.
- **Validation:** `npm run build` passed on 2026-08-05. Vite reported the existing large JavaScript-bundle warning only.
- **Learned:** Public source control must exclude local credentials/data and should not redistribute media without clear rights.
- **Next:** Run the baseline build, create the first public-safe commit, and confirm asset rights before adding media to GitHub.
