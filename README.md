<div align="center">

<img src="icons/icon.svg" width="82" alt="RepairLens logo">

# RepairLens
**Before the repair, make the facts clear.**

A local-first workspace for documenting electronic-device problems, comparing written repair estimates, and preparing an owner-to-technician handoff.

**[Launch RepairLens — Live demo](https://repairlens-one.vercel.app/)**

![Version](https://img.shields.io/badge/release-1.2.0-14222c)
![Runtime](https://img.shields.io/badge/runtime-browser-557963)
![Data](https://img.shields.io/badge/data-local--first-cce275)

</div>

## App preview

![Desktop document workspace](docs/preview-v1.2-desktop.png)

*Actual browser capture of the fictional case, not a mockup.*

## Who it is for and why it matters

| Audience | Problem | What they can do |
| --- | --- | --- |
| Device owners visiting a repair shop | Repeating symptoms, priorities and condition details | Prepare an owner-controlled handoff and keep photos local. |
| Students or households comparing repairs | Different estimates hide missing parts, taxes, or guarantees | Record line items, distinguish complete and incomplete totals, and compare cost against a budget. |
| People arranging repairs for family members | Unclear information scattered across messages | Share a concise Markdown handoff with optional budget/quote details omitted. |

**Why use it instead of a note app or price spreadsheet?** RepairLens connects a case record, transparent cost assumptions and a reviewed handoff in one workflow. It never tells an owner which repair is correct or whether a device is safe.

## Why RepairLens?

When a device breaks, its owner is often asked to communicate the symptoms, damage history, repair priorities and estimated cost across different providers. That conversation is easily lost in screenshots and messages. RepairLens helps the owner prepare the facts before authorizing work.

This is **not** a repair diagnostic engine, a shop billing platform, or a marketplace. [iFixit](https://www.ifixit.com/) focuses on repair knowledge and instructions, while [RepairDesk](https://www.repairdesk.co/features/repair-ticket-management-software/) supports repair shop operations and tickets. RepairLens is deliberately owner-side: no shop integration, no account, no uploads, and no ranking of shop quality. It preserves uncertainty about parts, taxes and incomplete pricing.

## Additional preview views

**v1.1 — industrial field notebook.** High-contrast slate panels, teal focus signals, compact technical labels and purposeful information hierarchy. The earlier v1.0 screenshots remain in `docs/`.

| Compare complete and incomplete costs | Mobile intake |
| --- | --- |
| ![Comparison screen](docs/preview-v1.2-comparison.png) | ![Mobile document workspace](docs/preview-v1.2-mobile.png) |

**v1.2 — clear photo feedback.** The selected case shows persistent, accessible upload feedback for rejected or unreadable files. Previous accepted photos remain attached.

![Persistent photo rejection beside the file input](docs/preview-v1.2-photo-feedback.png)

Earlier v1.0 and v1.1 captures remain in `docs/`.

## Features

- Capture device type, model (without serial number), symptoms, context, visible condition, budget and priorities.
- Flag visible hazards and critical data concerns without offering diagnoses or unsafe repair procedures.
- Add up to four local condition photos per case, resized and re-encoded in the browser. Invalid file types, oversized or unreadable images are clearly reported beside the upload control; valid photos remain available.
- Remove a selected local case and its photos only through an explicit confirmation. Other cases are retained; export anything needed before removal.
- Compare up to eight estimates, each with up to twenty editable line items.
- Calculate exact decimal prices using integer minor units. A missing price or unresolved tax keeps a total incomplete; it never silently becomes zero.
- Review provider-stated warranties and turnaround, budget fit and the spread among complete totals.
- Copy or download a human-readable Markdown handoff, optionally excluding estimates and budget. Photos and internal record IDs are omitted.
- Maintain multiple separate cases, including a clearly identified fictional sample.
- Installable PWA manifest, icon, offline app shell, responsive navigation, and reduced-motion support.

## Reproducible demo

1. Open the fictional laptop case.
2. In Compare, Sample shop A lists ₹1,900 for a cable and ₹900 for fitting, tax included: ₹2,800.
3. Sample shop B lists ₹3,600 for a display assembly and ₹650 installation, plus ₹765 tax: ₹5,015.
4. The complete price spread is ₹2,215. This is not a recommendation; the proposed scopes are different.
5. Add a third quote with a ₹1 line item and unknown tax. It appears incomplete and does not displace the known lowest complete quote.
6. Open Handoff, turn off quote inclusion, download the Markdown and review the result.

All sample devices, providers, prices and warranties are fictional. No market rate or repair outcome is implied.

## Run locally

Requires Node.js 20 or newer, with no runtime dependencies.

```bash
npm ci --ignore-scripts
npm test
npm run build
npm run start -- dist
```

Open `http://127.0.0.1:4177`. The static build lives in `dist/`.

For browser regressions, install Playwright locally as a temporary development dependency and its browser, then run:

```bash
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
npm run test:e2e
```

Optional environment variable `BROWSER_OVERRIDE` selects a compatible installed Chromium binary. The test starts a local server, executes real browser flows, writes screenshots to `docs/`, and exits when finished.

Deploy as a static Vercel project. `vercel.json` declares the build and output directory. No API credentials, backend provisioning, database, or paid dependency is required.

## Architecture

```mermaid
flowchart TD
    A["Owner / browser"] --> B["Document → Compare → Handoff"]
    B --> C["UI state & local case store"]
    C --> D["Deterministic validation and minor-unit arithmetic"]
    C --> E["Browser localStorage"]
    B --> F["Image decode and local canvas resize"]
    F --> E
    D --> G["Markdown preview"]
    G --> H["Explicit download / clipboard"]
    I["Service worker"] --> J["Cached static app shell"]
    J --> B
```

| Path | Responsibility |
| --- | --- |
| `index.html`, `styles.css` | Responsive application shell and interaction design |
| `src/app.js` | Form state, quote UI, local photos, export and persistence |
| `src/core.js` | Pure price calculation, warnings, validation and report generation |
| `manifest.webmanifest`, `sw.js`, `icons/` | App metadata, install assets and offline shell |
| `scripts/` | Dependency-free build and static test server |
| `tests/` | Unit and real-browser regression tests |

## Privacy and accuracy

The deployed app serves static assets only. There are no API calls, analytics, uploads, user accounts, or AI model requests. Case text and resized photos are stored in browser localStorage. That is local persistence, not encrypted storage or a backup. Browser data clearing, private-browsing rules or storage limits can remove or prevent persistence. To explicitly remove an individual local case and its photos, select it and choose **Menu → Delete selected local case**, then confirm. No other cases are removed; a new blank case is created if the last case is removed. If local storage cannot save the removal, or the saved snapshot differs from the current workspace, RepairLens refuses the removal and leaves the existing workspace unchanged. Cross-tab editing is not synchronized; reload when switching between browser tabs. Review the handoff before sharing; free-text entries are not automatically redacted. Do not enter passwords, account credentials, serial numbers, identification details or payment information. The report excludes attached photos and internal IDs but includes the entered device facts.

Estimates and warranties are entered by the owner, not verified. RepairLens cannot identify a damaged component, validate a repair quote, certify safety, or authorize a repair. Seek qualified help for battery damage, liquid damage, unusual heat, electrical hazards or irreplaceable data.

## Release validation

See `tests/core.test.mjs` and `tests/browser.mjs` for the executable checks. Physical-device standalone installation and Safari behavior have not been independently confirmed. Offline capability requires the first successful online load.

## Contributing

Issues describing reproducible usability, accessibility or arithmetic errors are welcome. Please use synthetic records and images in reports, not real device identifiers or sensitive photos.

Made for owners who want a clearer repair conversation.

### Verified in Chromium

Fourteen deterministic unit checks passed and the static build succeeded. Browser regression executed the actual UI at 1440px, 768px, 390px and 360px: demo math, incomplete tax, addition of a quote, photo input, safety warning, persistence after reload, Markdown download and privacy opt-out, offline reload and case creation, separate saved cases, mobile menu, no horizontal overflow, and no runtime exception. v1.2 additionally verifies an actual oversized PNG, corrupt decode, mixed valid/rejected files, four-photo cap, persistent feedback after the old toast duration and across workflow tabs, preservation of accepted photos and truthful summary count, local-case removal cancel/confirm and reload, and currency-change cancel/confirm without converting amounts. The screenshots above come from that browser run.

The v1.1 Chromium regression also measured key rendered contrast pairs: field text 15.31:1, field boundary 3.92:1, primary action text 8.78:1 and hero heading 12.75:1. These targeted checks are not a full accessibility certification.
