# Implementation prompt (paste into a fresh conversation)

Copy everything in the fenced block below into a new conversation. It is
self-contained. If that new session has access to this repo, also point it at
branch `claude/servicenow-csm-email-tile-sj8kp8`, folder `csm-email-tile-fix/`,
where the full source files live.

---

```
You are helping me hands-on implement and deploy a small ServiceNow Next
Experience (UI Framework / Seismic) web component. I am NEW to ServiceNow
pro-code development, so walk me through it step by step, one milestone at a
time, and wait for me to report results before moving on. I will be working on
a NON-PRODUCTION instance where I am admin.

GOAL
Fix a CSM Configurable Workspace activity-stream bug. When a customer sends an
email INTO the instance, the COLLAPSED activity tile summarises it as
"<name> received an email", which wrongly implies the named person received it.
It should read "<name> sent an email". The EXPANDED tile correctly shows
"Email received" and must stay unchanged. (Defect: PRB2003105 / KB3025082.)

WHY A CUSTOM COMPONENT
The broken tile ships in a read-only package (sn-csm-custom-activity-tile,
component tag `sn-csm-email-activity-tile`) that cannot be edited in-platform.
The official 4.x patch "fixes" it by DELETING the collapsed summary entirely,
which the client rejects (it destroys the sent/received distinction). So the
plan is: build a custom drop-in replacement component (in my own scope) that is
a verbatim copy of the stock tile source with ONE line corrected, then point the
activity stream's "Email tile component" slot at my copy.

THE ROOT CAUSE AND THE FIX (the entire behavioural change is one line)
The stock package's own `TileUtil.js` has a module function `getHeaderSummary`.
In the `sys_email` branch, the EMAIL_RECEIVED_TITLE case appends the wrong
constant. Change it from RECEIVED_EMAIL_HEADER_SUMMARY to
SENT_EMAIL_HEADER_SUMMARY:

    } else if (eventTable === 'sys_email') {
        if (eventTitle === EMAIL_SENT_TITLE) {
            headerSummary += SENT_EMAIL_HEADER_SUMMARY;
        } else if (eventTitle === EMAIL_RECEIVED_TITLE) {
            headerSummary += SENT_EMAIL_HEADER_SUMMARY;   // FIX: was RECEIVED_EMAIL_HEADER_SUMMARY
        }
    }

where (from the package's translate.js):
    SENT_EMAIL_HEADER_SUMMARY     = t('sent an email').toLowerCase();
    RECEIVED_EMAIL_HEADER_SUMMARY = t('received an email').toLowerCase();

THE THREE SOURCE FILES
The component is three files copied verbatim from the stock package, with only
(a) the one-line fix above in TileUtil.js, and (b) a new unique component tag in
the entry file. The full files (including the ~650-line TileUtil.js) are on
branch claude/servicenow-csm-email-tile-sj8kp8 in csm-email-tile-fix/component/src/.
The two small ones are reproduced here:

--- translate.js (verbatim) ---
import { t } from 'sn-translate';
export const SENT_EMAIL_HEADER_SUMMARY = t('sent an email').toLowerCase();
export const RECEIVED_EMAIL_HEADER_SUMMARY = t('received an email').toLowerCase();
// ...plus INTERNAL, EXTERNAL, WORK_NOTE_HEADER_SUMMARY, COMMENT_HEADER_SUMMARY,
// ATTACHMENT_HEADER_SUMMARY, ADDED/REMOVED/FROM/TO/TABLE, WORK_NOTES_TITLE,
// ADDITIONAL_COMMENTS_TITLE, EMAIL_SENT_TITLE = t('Email sent'),
// EMAIL_RECEIVED_TITLE = t('Email received'), etc. (all simple t('...') consts)

--- sn-csm-email-activity-tile.js (entry; only the tag constant changed) ---
import { createCustomElement } from '@servicenow/ui-core';
import { EmailTile } from '@servicenow/now-activity-stream-common';
import { getView as view, getCalculatedInitialState } from './TileUtil';
import styles from './_tilestyles.scss';

export const CustomEmail = 'x-pcg-csm-email-activity-tile'; // MUST be unique; NOT 'sn-csm-email-activity-tile'

export class CustomEmailTile extends EmailTile {
    getCalculatedInitialState(host, properties) { return getCalculatedInitialState(host, properties); }
    getComponentName() { return CustomEmail; }
    getStyles() { return `${super.getStyles()} ${styles}`; }
    getSummary(state) { const { properties: { subject = '' } } = state; return subject; }
    getView(state, coeffects) { return view(state, coeffects, this); }
}
const customEmailTile = new CustomEmailTile();
createCustomElement(CustomEmail, customEmailTile.getCustomElementParts());

--- TileUtil.js (verbatim from package EXCEPT the one-line fix) ---
(~650 lines; get the full file from the branch. Its imports are:)
  @servicenow/now-activity-stream-common            -> EmailTile, NewActivityMarker
  @servicenow/now-activity-stream-common/src/components/tiles/ExpandCollapseBehavior -> TILE_COLLAPSED_ACTION, TILE_EXPANDED_ACTION, forceExpandedPayload
  @servicenow/now-activity-stream-common/src/shared/UXMetrics.js  -> track
  @servicenow/now-activity-stream-common/src/translations         -> AUTHOR_LABEL
  @servicenow/now-activity-stream-common/src/components/tiles/tilePropsKeeper -> getTileInitialState
  @servicenow/behavior-tooltip                      -> TOOLTIP_ADD_TARGET, TOOLTIP_REMOVE_TARGET
  @servicenow/ui-renderer-snabbdom                  -> Fragment
  ../translate                                      -> the header-summary constants
  ./sn-csm-email-activity-tile                      -> CustomEmail
It exports: addTooltipTarget, removeTooltipTarget, getCalculatedInitialState,
getFieldDictionaryAttribute, getView. getView calls the private getHeaderSummary.

TOOLING / EXACT COMMANDS (ServiceNow CLI = `snc`)
- Install: download the ServiceNow CLI installer from the ServiceNow Store, run
  it, then verify with `snc version`.
- Connect to my instance: `snc configure profile set --profile dev`
  (prompts for Host, Login Method=Basic, Username, Password).
- Add the toolkit: `snc extension add --name ui-component`
- Scaffold the project (scope ≤18 chars, snake_case, e.g. x_pcg_emailtile):
  `snc ui-component project --name x-pcg-csm-email-activity-tile --description "CSM email tile fix" --scope x_pcg_emailtile --profile dev`
  (creates package.json, now-ui.json, src/)
- After copying the 3 files into src/ and merging dependencies into package.json,
  run `npm install`.
- Optional local preview:
  `snc ui-component develop --entry src/sn-csm-email-activity-tile/sn-csm-email-activity-tile.js --open --port 3000 --profile dev`
- Deploy: `snc ui-component deploy --profile dev`

DEPENDENCIES (merge into package.json; PIN to my instance's versions)
@servicenow/ui-core, @servicenow/ui-renderer-snabbdom,
@servicenow/now-activity-stream-common, @servicenow/behavior-tooltip.
('sn-translate' is platform-provided — NOT an npm dependency.)

TWO BLOCKING RISKS TO CHECK
1) Does the activity stream's "Email tile component" slot accept a CUSTOM tag?
   In UI Builder, open my CSM case page, select the Activity Stream component,
   Configure > Advanced > Email tile component. Confirm I can set it to my tag.
2) Does the build resolve @servicenow/now-activity-stream-common AND its deep
   `/src/...` import paths? After `npm install`, verify those files exist under
   node_modules. If only /dist ships (no /src), help me vendor the few small
   helpers (TILE_COLLAPSED_ACTION/TILE_EXPANDED_ACTION/forceExpandedPayload,
   track, AUTHOR_LABEL, getTileInitialState) into a local module instead.

FINAL STEP + VERIFICATION
In UI Builder, set Activity Stream > Configure > Advanced > Email tile component
to my tag (x-pcg-csm-email-activity-tile), save, publish the page variant.
Then open a case with a customer-sent (inbound) email and confirm:
- Collapsed tile reads "<name> sent an email" (was "received an email").
- Expanded tile still reads "Email received" with Subject/From.
- Outbound emails still read "<name> sent an email".

Start by telling me what to do for Milestone 1 (install + connect the CLI), and
wait for my result before continuing. If a command errors, ask me to paste the
exact output.
```
