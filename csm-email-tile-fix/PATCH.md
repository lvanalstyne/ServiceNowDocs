# The fix — exactly one functional line

## What changes

In `TileUtil.js`, inside the module-private `getHeaderSummary(state)`, the
`sys_email` branch for **received** email:

```diff
  } else if (eventTable === 'sys_email') {
      if (eventTitle === EMAIL_SENT_TITLE) {
          headerSummary += SENT_EMAIL_HEADER_SUMMARY;
      } else if (eventTitle === EMAIL_RECEIVED_TITLE) {
-         headerSummary += RECEIVED_EMAIL_HEADER_SUMMARY;   // "received an email"
+         headerSummary += SENT_EMAIL_HEADER_SUMMARY;       // "sent an email"
      }
  }
```

That is the entire behavioural change. Everything else in the three source
files is a verbatim copy of the stock `sn-csm-custom-activity-tile` sources.

## Why this is correct

- `EMAIL_RECEIVED_TITLE` = `t('Email received')` is the **event title** for an
  **inbound** email — one a customer/contact **sent to us**. The expanded tile
  correctly shows "Email received" (the title), and we leave that untouched.
- The **collapsed header summary** describes the action from the named party's
  point of view. For an inbound email the named party is the **sender**, so the
  correct summary is `SENT_EMAIL_HEADER_SUMMARY` = `t('sent an email')`.
- Result: collapsed reads `<name> sent an email`; expanded still reads
  `Email received`. Matches the desired behaviour and preserves the
  sent/received distinction that the official 4.x "fix" deletes.

## The only other edit (not a behaviour change)

`sn-csm-email-activity-tile.js`: the registered custom-element tag constant
`CustomEmail` is changed from the stock `'sn-csm-email-activity-tile'` to a new
unique tag (placeholder `'x-pcg-csm-email-activity-tile'`). This is required
because the stock tag belongs to the read-only scope; your component must
register under its own tag. `getComponentName()` returns this constant and
`TileUtil.expandAndFetch` compares against it (to fire the email-reply fetch),
so it stays internally consistent — just pick your real tag in one place.

## Provenance / how to trust these files

`reference/ORIGINAL-*.js` are the unmodified sources extracted from the supplied
package XML (`sn-csm-custom-activity-tile`). Diff the corrected files against
them to confirm the change set is exactly: (1) the one summary line above,
(2) the explanatory comment around it, (3) the `CustomEmail` tag constant +
its comment. Before building, also diff `reference/ORIGINAL-*.js` against the
authoritative sources in your instance's `sn-csm-custom-activity-tile` package
to confirm your version matches (these were extracted from one package export).
