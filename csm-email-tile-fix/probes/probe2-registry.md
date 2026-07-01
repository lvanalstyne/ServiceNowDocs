# Probe 2 — Can the build resolve @servicenow/now-activity-stream-common (incl. deep /src)? (BLOCKING)

This is the main build risk. The component imports `EmailTile` +
`NewActivityMarker` from the package root **and** several **deep `/src/...`
paths** (see below). The scoped npm registry must serve the package at your
instance's version AND expose its `/src` tree.

## Deep imports that must resolve (from TileUtil.js)
```
@servicenow/now-activity-stream-common/src/components/tiles/ExpandCollapseBehavior  -> TILE_COLLAPSED_ACTION, TILE_EXPANDED_ACTION, forceExpandedPayload
@servicenow/now-activity-stream-common/src/shared/UXMetrics.js                      -> track
@servicenow/now-activity-stream-common/src/translations                            -> AUTHOR_LABEL
@servicenow/now-activity-stream-common/src/components/tiles/tilePropsKeeper         -> getTileInitialState
@servicenow/now-activity-stream-common                                             -> EmailTile, NewActivityMarker
```

## Steps

1. Authenticate the ServiceNow CLI to the instance and scaffold a UI component:
   ```bash
   snc ui-component project --name x-pcg-csm-email-activity-tile
   # (or: now-cli ui-component ...  depending on your CLI version)
   ```
2. Determine the instance's now-activity-stream-common version. Either:
   - read it from the `@servicenow/now-activity-stream-common` lib component
     record on the instance, or
   - `npm view @servicenow/now-activity-stream-common versions` against the
     ServiceNow scoped registry your CLI is configured with.
3. Add the dependency pinned to that version and install:
   ```bash
   npm install @servicenow/now-activity-stream-common@<version>
   ```
4. **Verify the deep paths exist** in the installed package:
   ```bash
   ls node_modules/@servicenow/now-activity-stream-common/src/components/tiles/ExpandCollapseBehavior*
   ls node_modules/@servicenow/now-activity-stream-common/src/shared/UXMetrics.js
   ls node_modules/@servicenow/now-activity-stream-common/src/translations*
   ls node_modules/@servicenow/now-activity-stream-common/src/components/tiles/tilePropsKeeper*
   ```
   PASS = all four resolve.

## Fallback if /src is NOT published (only /dist ships)

Do NOT abandon the approach. The deep imports are small, stable helpers:
- `TILE_COLLAPSED_ACTION` / `TILE_EXPANDED_ACTION` are action-name string
  constants; `forceExpandedPayload` a tiny helper.
- `track` is a metrics call (can be stubbed to a no-op if metrics are
  non-essential).
- `AUTHOR_LABEL` is a translated label.
- `getTileInitialState` reads kept props.

Options, in order of preference:
1. Re-point the deep imports at the package's published entry (e.g. the `/dist`
   or root export) if those symbols are re-exported there.
2. Vendor the helpers: copy the needed functions/constants into a local
   `vendor/` module within your scope and import from there. Keep them
   byte-for-byte from the instance's now-activity-stream-common source so
   behaviour matches.
3. If `track`/metrics are the only blockers, stub them locally.

Record which path you took in this file so the choice is documented for the
next upgrade.
