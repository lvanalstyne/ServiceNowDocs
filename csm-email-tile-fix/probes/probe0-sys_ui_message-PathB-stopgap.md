# Probe 0 — sys_ui_message (Path B stopgap ONLY — deprioritized)

You chose Path A (do it right) and are NOT adopting the 4.x patch, so Path B is
documented only as an emergency same-day band-aid. It is fragile for two
reasons we confirmed from the package:

1. Translations come from **`sn-translate`** (`import { t } from 'sn-translate'`),
   a client-side Next Experience translate library — not server-side
   `gs.getMessage`.
2. The package ships **zero `sys_ui_message` records**, so we cannot assume
   `received an email` exists as an overridable platform message at all.

So the on-screen **MSG** debug prefix (System Localization > Enable I18N
Debugging) is NOT a reliable Step 0 here — it is a server-rendered-UI affordance
that likely will not surface inside the Seismic workspace, giving a false
negative. Query the table directly instead.

## Direct check (All > Scripts - Background, non-prod)
```javascript
['received an email', 'sent an email'].forEach(function (k) {
  var m = new GlideRecord('sys_ui_message');
  m.addQuery('key', k);
  m.query();
  gs.info('[msg] key="{0}" count={1}', k, m.getRowCount());
  while (m.next()) {
    gs.info('   -> lang={0} scope={1} message="{2}"',
      m.getValue('language'),
      m.sys_scope.getDisplayValue(),
      m.getValue('message'));
  }
});
```

## If (and only if) you must ship a stopgap
- If a record for `received an email` exists: create/override per language with
  message `sent an email`. Note its scope; you may need to shadow it from a
  higher-precedence scope.
- Even then, the `sn-translate` client bundle may be what actually renders, so
  the override may not take without a translation re-harvest + client cache
  flush. Test in the workspace, not just the record.
- **Global blast radius + semantic inversion**: the key literally named
  "received an email" will display "sent an email" everywhere it is used.
  Document it and remove it the moment Path A ships.
