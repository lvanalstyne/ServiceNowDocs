# Probe 1 — Does the "Email tile component" slot accept a custom tag? (BLOCKING)

This decides whether the whole approach works. The KB workaround proves the
slot is editable (it has you *clear* it); we need to confirm it accepts a
*custom* component, not only the stock one.

## A. Find the property and its field type

1. In the platform UI: **All > UI Builder**, open the affected workspace
   experience (e.g. CSM Configurable Workspace), open the case page variant
   used in the screenshots (e.g. Front-Line Case Page).
2. Select the **Activity Stream** component on the canvas.
3. Right pane: **Configure > Advanced**. Locate **Email tile component**.
   Note its current value (should reference `sn-csm-email-activity-tile`).

## B. Confirm the field accepts an arbitrary registered tag

Inspect how the slot stores its value (it is part of the activity-stream
config, NOT the sn-csm-custom-activity-tile package, so it is not in the XML
you supplied). Two possibilities:

- **Free-text component tag (string):** any deployed custom-element tag works.
  Lowest risk.
- **Reference to a registered component** (`sys_ux_macroponent` /
  component-definition): your custom tile must be registered as a macroponent
  in your scope (the CLI deploy does this) and must appear as selectable.

### Background script to inspect the slot's stored value + dictionary
Run in **All > Scripts - Background** (non-prod first). Adjust the field/table
once you confirm where the slot value is persisted (UI Builder page element
config is typically in `sys_ux_screen` / `sys_ux_client_state` /
`sys_ux_page_element` property JSON):

```javascript
// Find the dictionary definition of any field literally named like the slot,
// to see whether it is a string or a reference.
var gr = new GlideRecord('sys_dictionary');
gr.addQuery('column_label', 'CONTAINS', 'Email tile component');
gr.query();
while (gr.next()) {
  gs.info('[slot-field] table={0} column={1} type={2} reference={3}',
    gr.getValue('name'), gr.getValue('element'),
    gr.getValue('internal_type'), gr.getValue('reference'));
}
```

## C. Decisive end-to-end test (do this once the component is deployed)

1. Set **Email tile component** to your custom tag
   (`x-pcg-csm-email-activity-tile`).
2. Save, reload the workspace, open a case with an inbound email.
3. PASS = collapsed tile renders via your component and shows
   `<name> sent an email`; expanded still shows `Email received`.

If the field refuses the custom value (validates against an allow-list), the
slot is reference-bound to a registered set — then confirm your macroponent is
registered/eligible, or raise it as a blocker before investing further.
