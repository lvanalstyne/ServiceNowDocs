# CSM Activity Stream — "received an email" → "sent an email" fix (Path A)

Fixes the collapsed activity-stream tile that summarises an **inbound** email as
`<name> received an email` (implying the named contact received it) when they
actually **sent** it. Desired: `<name> sent an email`. Expanded tile correctly
shows `Email received` and is left unchanged.

- **Defect:** `PRB2003105` / `KB3025082`.
- **Why not the official fix:** component 4.3.0 / Zurich Patch 4.0.1 *remove the
  collapsed summary entirely* — deleting the sent/received distinction instead
  of correcting it. Client considers losing the summary a deal-breaker, same as
  the bug. (Also, 4.0.1 was not actually available as of testing despite the
  KB's June 11 claim.) **We are not adopting the patch.**
- **Approach:** ship a custom drop-in replacement component (our own scope) that
  is a verbatim copy of the stock tile source with **one functional line fixed**,
  then re-point the Activity Stream "Email tile component" slot at it.

> **New to ServiceNow pro-code?** Start with **`GETTING-STARTED.md`** — a
> calm, click-by-click walkthrough (install the tool → connect → build → deploy
> → verify). This README is the condensed reference version.

## Root cause (confirmed from package source)

`sn-csm-custom-activity-tile` is read-only, but its source is readable and
self-contained. The bug is in **this package's own** `TileUtil.js`
(`getHeaderSummary`), not in the base `@servicenow/now-activity-stream-common`
library — so we only need to copy three small-ish files and change one line.
See `PATCH.md` for the exact diff.

## What's in this kit

```
csm-email-tile-fix/
├── README.md                  ← you are here (runbook)
├── PATCH.md                   ← the exact one-line change + provenance
├── component/
│   ├── now-ui.snippet.json    ← reference fields; merge into the generated now-ui.json
│   ├── package.deps.json      ← deps + full import surface; merge into package.json
│   └── src/
│       ├── translate.js                          (verbatim stock source)
│       └── sn-csm-email-activity-tile/
│           ├── sn-csm-email-activity-tile.js      (stock + new tag constant)
│           ├── TileUtil.js                        (stock + the 1-line fix)
│           └── _tilestyles.scss                   (minimal; see note in file)
├── reference/                 ← unmodified extracted originals, for diffing
│   ├── ORIGINAL-translate.js
│   ├── ORIGINAL-sn-csm-email-activity-tile.js
│   └── ORIGINAL-TileUtil.js
└── probes/
    ├── probe1-slot-field.md             ← BLOCKING: slot accepts a custom tag?
    ├── probe2-registry.md               ← BLOCKING: deps + deep /src resolve?
    └── probe0-sys_ui_message-PathB-stopgap.md   ← emergency band-aid only
```

## Prerequisites

- A **non-prod / sub-prod instance** to build and verify on.
- **ServiceNow CLI** (`snc` / `now-cli`) with the `ui-component` capability,
  authenticated to the instance, and a **scoped application** to deploy into
  (e.g. `x_pcg_csm_email_tile`).
- Roles to edit the workspace experience in **UI Builder** (admin).

## Runbook

### 0. Run the two blocking probes first
Do not build until both pass — they are the only real unknowns.
- **`probes/probe1-slot-field.md`** — confirm the "Email tile component" slot
  accepts a custom registered tag.
- **`probes/probe2-registry.md`** — confirm `@servicenow/now-activity-stream-common`
  (and its deep `/src/...` paths) resolve at your instance version; if not, use
  the documented vendor-the-helpers fallback.

### 1. Scaffold the component
```bash
snc ui-component project --name x-pcg-csm-email-activity-tile   # in your scoped app
```
Pick your real scope + tag. The tag is immutable once chosen and must NOT equal
`sn-csm-email-activity-tile`.

### 2. Drop in the source
- Copy `component/src/translate.js` and the
  `component/src/sn-csm-email-activity-tile/` folder into the scaffold's `src/`.
- Point the scaffold entry (in the generated `now-ui.json`) at
  `sn-csm-email-activity-tile/sn-csm-email-activity-tile.js`.
- In `sn-csm-email-activity-tile.js`, set `CustomEmail` to your real tag
  (placeholder is `x-pcg-csm-email-activity-tile`). This is the single source of
  truth for the tag.
- Merge `component/now-ui.snippet.json` and `component/package.deps.json` into the
  scaffold's `now-ui.json` / `package.json`, pinning dependency versions to
  your instance (see probe 2).
- Optional: paste the stock `_tilestyles.scss` for pixel parity (see file note).

### 3. Verify the diff is exactly the intended change
```bash
diff reference/ORIGINAL-TileUtil.js                   component/src/sn-csm-email-activity-tile/TileUtil.js
diff reference/ORIGINAL-sn-csm-email-activity-tile.js component/src/sn-csm-email-activity-tile/sn-csm-email-activity-tile.js
diff reference/ORIGINAL-translate.js                  component/src/translate.js
```
Expect only: the summary line + its comment in TileUtil.js, and the
`CustomEmail` tag + its comment in the tile file. `translate.js` should be
identical. Also diff `reference/ORIGINAL-*` against your instance's actual
`sn-csm-custom-activity-tile` sources to confirm your version matches.

### 4. Build & deploy
```bash
npm install
snc ui-component develop   # local dev/preview, optional
snc ui-component deploy     # push the scoped app to the instance
```

### 5. Re-point the slot
UI Builder → workspace experience → case page variant → **Activity Stream**
component → **Configure > Advanced > Email tile component** → set to your tag
(`x-pcg-csm-email-activity-tile`). Save and publish the variant.

### 6. Verify (the deliverable)
On a case with an inbound (customer-sent) email, in the workspace:
- **Collapsed:** `<name> sent an email`  ✅ (was "received an email")
- **Expanded:** `Email received` + Subject/From  ✅ (unchanged)
- Outbound email still summarises as `<name> sent an email` (unchanged path).
- Expanding still triggers the email-reply fetch (the `getComponentName()` ===
  `CustomEmail` check in `expandAndFetch` still matches your tag).
- Other tiles (work notes, comments, attachments, field changes) unchanged.

## Upgrade / maintenance notes

- Because this is in your own scope, instance upgrades won't overwrite it, and
  it preserves the summary regardless of the 4.x patch.
- On each platform upgrade, re-run probe 2 (deep `/src` imports can move) and
  re-diff `reference/ORIGINAL-*` against the new stock sources to catch upstream
  changes to `getView`/`getHeaderSummary` you may want to fold in.
- If you ever shipped the Path B message override as a stopgap, remove it once
  this is live (see `probes/probe0-...md`).
