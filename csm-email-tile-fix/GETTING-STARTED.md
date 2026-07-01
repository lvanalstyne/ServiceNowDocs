# Getting started (beginner walkthrough)

You're doing the build yourself and you're new to ServiceNow pro-code. This is a
calm, do-this-then-that guide. The actual fix is one word; the work is the
developer tooling around it. Expect the tooling setup (Milestones 1–2) to be the
slow part — budget a couple of focused hours the first time, and don't worry if
you hit friction there. **Do everything on a NON-PRODUCTION instance.**

There are checkpoints ("✅ You'll know it worked when…"). When one fails, copy the
exact error and come back — that's the fastest way through.

---

## Milestone 0 — Make sure you have the basics (10 min)

You need:
- [ ] A **non-production** ServiceNow instance (dev or sub-prod) you can log into
      as **admin**. Not production.
- [ ] Permission to **install software** on your computer.
- [ ] The instance has the **`sn_cli_metadata` plugin** active (an admin can
      check under **All > Plugins**). The CLI needs it.

If you only have a production instance, stop and tell me — we do not build
straight against prod.

---

## Milestone 1 — Install the developer tool and connect it to your instance

The tool is the **ServiceNow CLI** (`snc`) — a program you run in a terminal
(Command Prompt on Windows, Terminal on Mac).

1. **Download the installer** from the ServiceNow Store:
   https://store.servicenow.com/sn_appstore_store.do#!/store/application/9085854adbb52810122156a8dc961910
2. Extract it, run the installer for your OS (Windows:
   `snc-...-windows-x64-installer.exe`), follow the prompts.
3. **Close and reopen** your terminal, then check it installed:
   ```
   snc version
   ```
   You should see something like `"snc": "1.1.0"`.

4. **Connect the CLI to your instance** (creates a "profile" — a saved
   connection). Run:
   ```
   snc configure profile set --profile dev
   ```
   It will ask you, one at a time:
   - **Host** — your instance URL, e.g. `https://yourinstance.service-now.com`
   - **Login Method** — type `Basic` (simplest to start)
   - **Username / Password** — your admin login on that instance
   - **Default output format** — type `table`

   (Credentials are stored in your OS keychain, not in a plain file.)

✅ **You'll know it worked when** `snc version` prints a version, and a quick test
like `snc record list --table sys_user --limit 1 --profile dev` returns a row
instead of an auth error.

---

## Milestone 2 — Run the two "will this even work?" checks (the probes)

Before building anything, confirm the approach is viable on your instance. Both
are in the `probes/` folder; here's the short version.

### Probe 1 — can the activity stream point at a custom tile? (in the browser)
1. In the instance: **All > UI Builder**, open your CSM workspace experience and
   the case page you saw the bug on.
2. Click the **Activity Stream** component on the page.
3. Right side: **Configure > Advanced > Email tile component**. Confirm it
   currently names `sn-csm-email-activity-tile` and that the field lets you
   type/select a different value. (We'll set it to our tile in Milestone 5.)

### Probe 2 — can the build download ServiceNow's tile library? (after Milestone 3 scaffold)
This one needs the project from Milestone 3, so do it there. It's the riskiest
step; full instructions and a fallback are in `probes/probe2-registry.md`.

✅ **You'll know it's worth continuing when** Probe 1 shows the field is editable.
If the field is locked or only offers a fixed list, send me a screenshot before
going further.

---

## Milestone 3 — Create the project and drop in the fixed code

1. **Add the component toolkit** to the CLI (one time):
   ```
   snc extension add --name ui-component
   ```
2. **Create your project.** Pick a short scope (lowercase, ≤18 chars,
   `x_yourco_emailtile` style). Run:
   ```
   snc ui-component project --name x-pcg-csm-email-activity-tile --description "CSM email tile - sent/received fix" --scope x_pcg_emailtile --profile dev
   ```
   This creates a new project folder with `package.json`, **`now-ui.json`**, and
   a `src/` folder. (`now-ui.json` is the project's config file — that's where
   the scope lives.)

3. **Copy the fixed code in.** From this kit, copy:
   - `component/src/translate.js` → the project's `src/`
   - the whole `component/src/sn-csm-email-activity-tile/` folder → the project's
     `src/`

4. **Set your real tag in one place.** Open
   `src/sn-csm-email-activity-tile/sn-csm-email-activity-tile.js` and set
   `CustomEmail` to the tag you used as the project `--name` (e.g.
   `'x-pcg-csm-email-activity-tile'`). It must NOT be `'sn-csm-email-activity-tile'`.

5. **Point the project at our entry file.** In `now-ui.json`, make sure the
   component's source/entry is
   `src/sn-csm-email-activity-tile/sn-csm-email-activity-tile.js`, and that
   `scopeName` matches your scope. Use `component/now-ui.snippet.json` in this kit
   as a reference for the fields.

6. **Add the libraries the code needs.** Merge the dependencies from
   `component/package.deps.json` into the project's `package.json`, then run
   `npm install` inside the project folder. **Now do Probe 2** to confirm the
   `now-activity-stream-common` deep imports resolved (see
   `probes/probe2-registry.md`). This is the step most likely to need my help —
   if `npm install` or the import check errors, paste me the output.

✅ **You'll know it worked when** the project folder exists, your files are under
`src/`, `npm install` finishes without errors, and Probe 2's `ls` checks all find
the files.

---

## Milestone 4 — Build and deploy to the instance

1. **(Optional) preview locally** to catch errors early:
   ```
   snc ui-component develop --entry src/sn-csm-email-activity-tile/sn-csm-email-activity-tile.js --open --port 3000 --profile dev
   ```
2. **Deploy** the component to your instance:
   ```
   snc ui-component deploy --profile dev
   ```

✅ **You'll know it worked when** deploy completes without errors and your scope
(`x_pcg_emailtile`) shows up on the instance with the component in it.

---

## Milestone 5 — Switch the activity stream to your tile, and verify

1. Back in **UI Builder** (Probe 1's spot): **Activity Stream > Configure >
   Advanced > Email tile component**. Set it to your tag
   (`x-pcg-csm-email-activity-tile`). **Save**, then **publish** the page variant.
2. Reload the workspace, open a case with a **customer-sent (inbound)** email.

✅ **The fix is done when:**
- Collapsed tile reads **"<name> sent an email"** (was "received an email").
- Expanded tile still reads **"Email received"** with Subject/From.
- Outbound emails still read "<name> sent an email".
- Other activity (work notes, comments, attachments) looks unchanged.

If collapsed still says "received", the slot may not have repointed or the page
wasn't republished — tell me what you see and I'll help pin it down.

---

## If you get stuck

The two spots beginners hit are: (a) the CLI not connecting in Milestone 1, and
(b) `npm install` / deep-import errors in Milestone 3. For either, paste the exact
command you ran and the full error text. Don't push through with workarounds you're
unsure about — check with me first.
