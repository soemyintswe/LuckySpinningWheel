# Lucky Spinning Wheel Roadmap

## Project Goal

Upgrade Lucky Spinning Wheel at `luckydraw.mksdev.asia` with a vibrant festive design, strict multi-tenant (`org_id`) Event & Prize Inventory management, and seamless PromoHub integration. Preserve the existing standalone wheel functionality and default experience throughout.

## Phased Execution Checklist

### Phase A1 — Vibrant Festive UI & Clean Embed Mode (`?embed=1`) [x] Completed

- [x] Add a royal purple and indigo gradient backdrop.
- [x] Style the wheel with a golden metallic rim and glowing lights.
- [x] Add a prominent 3D SPIN button and a confetti celebration for wins.
- [x] Support a clean iframe layout with `?embed=1`, adapting to narrow screens.
- [x] Preserve existing mode controls and draw handlers.

Completion note — Carnival styling and embed layout added in `src/style.css`, `src/main.jsx` and `src/PromoHubWheel.jsx`. Typecheck, lint, three unit tests and production build passed. Firebase Hosting release completed and HTTP 200 served bundle `index-BPuCH5n0.js`. Live prize redemption was not exercised.

### Phase A2 — Multi-Tenant (`org_id`) Events & Prize Inventory Control [x] Completed for requested scope

- [x] Add event creation with organization, start and end date and time.
- [x] Support first, second, third, consolation and blank tiers, with cash or physical prizes and quantities.
- [x] Select prizes with weights from tiers whose `remainingQty > 0` and record inventory changes with each draw.
- [x] Apply the dual auto-close rule when `endAt` passes or all `remainingQty === 0`.
- [x] Show an unclaimed prize summary and distinguish remaining inventory from claimed prizes.
- [ ] Apply Master/Paid and Trial license tier limits in a future scope.
- [x] Verify weighted selection and closure logic with unit tests.

Completion note — Added the event editor, live inventory and countdown, claimed badges and weighted redemption transaction in `src/WheelEvents.jsx`, `src/wheelEventLogic.js` and `src/PromoHubWheel.jsx`. Typecheck, lint, five tests and build passed. Hosting release completed and HTTP 200 served bundle `index-BMKqudUi.js`. PromoHub Firestore must permit the event queries and transaction writes for the deployed UI to work. Live redemption was not exercised. License enforcement remains pending.

### Phase A3 — Seamless Admin Handoff & Auto-Fill Coupon Redemption [x] Completed for requested URL UI scope

- [ ] Plan the PromoHub Admin handoff entry point `?admin=1&org=<orgId>&token=<uid>` and confirm the authentication requirements before implementation. A UID alone does not establish an authenticated session.
- [x] Support customer auto-fill and automatic verification via `?code=<CODE>` or `?mode=promohub&org=<orgId>&code=<CODE>`.
- [x] Select the URL event when provided, otherwise the coupon's linked event.
- [ ] Require `code.org_id === event.org_id` before redemption.
- [ ] Preserve coupon redemption results and audit history, and verify the standalone mode remains available.
- [x] Build, verify and deploy to Firebase Hosting.

Completion note — URL auto-fill, automatic verification and event selection were added to `src/main.jsx` and `src/PromoHubWheel.jsx`. Typecheck, lint, five tests and build passed. Hosting release completed with bundle `index-C-vDfsus.js`. Admin handoff remains pending. Live coupon redemption was not exercised.

## Token-Saving & Checkpoint Rules

- Update this file after every completed phase, checking off completed items and recording unfinished work.
- Keep the codebase compiling cleanly at each step. Run the relevant checks before recording a phase as complete.
- Work one phase at a time in token-limited sessions. Record changed files, check results and the next action at each checkpoint.
- Keep deployment status separate from implementation status and record the deployed version when applicable.

## Checkpoint

- Status: Phase A1, requested Phase A2 scope and Phase A3 URL UI completed and deployed. License enforcement and Admin handoff remain pending.
- Next action: Verify the URL flow with a test coupon when available.
