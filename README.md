# 📐 Contract Harness

> Brokerless consumer-vs-provider JSON contract verifier for breaking renames & enums

![License](https://img.shields.io/badge/license-MIT-blue) ![Privacy](https://img.shields.io/badge/privacy-no%20uploads-black) ![Offline](https://img.shields.io/badge/offline-first-8b5cf6) ![Audited](https://img.shields.io/badge/audited-96%2F100-10b981) ![PRs](https://img.shields.io/badge/PRs-welcome-green) ![CI](https://img.shields.io/github/actions/workflow/status/Kayforkind/NavigatorsLab-Contract-Harness/ci.yml?label=CI)

<h4 align="center">
  &#9654; <a href="https://navigatorslab.com/Contract-Harness"><strong>Open on navigatorslab.com/Contract-Harness</strong></a> &mdash; free, MIT open source, zero sign-up, nothing uploaded<br>
  <a href="https://navigatorslab.com/#catalogcontractharness.html">Direct Tool URL</a> &middot; <a href="https://kayforkind.github.io/NavigatorsLab-Contract-Harness/demo.html">Run on GitHub Pages</a> &middot; <a href="./demo.mp4">🎬 Watch Walkthrough Video (demo.mp4)</a>
</h4>

![Contract Harness Hero Preview](poster.jpg)

**Problem solved:** Backend response renames, type changes, and enum removals ship green in isolated service repos and crash consumers in production.

**Why existing tools miss it:** Hosted contract brokers require SaaS credentials, webhooks, and CI token plumbing across repositories.

---

## 🎬 Live Walkthrough Video

- **1280×720 Walkthrough Video:** [`demo.mp4`](./demo.mp4) (also hosted at [`https://navigatorslab.com/#catalogvideos/contractharness.mp4`](https://navigatorslab.com/#catalogvideos/contractharness.mp4))
- **Visual Identity:** Swiss International Protocol Spec Studio (Pure Gallery White & Klein Blue)

![Contract Harness Live Diagnostic Interface](shot.png)

---

## 📖 Complete Step-by-Step User Guide

### Step 1: Paste Consumer & Provider Contracts Side-by-Side
- **UI Control:** Dual Contract Editor (#field-before & #field-after)
- **How to do it:** Paste your Consumer expectations JSON (`C.01`) on the left and Provider live schema JSON (`P.02`) on the right, or click **Format JSON** / load a scenario preset.
- **Expected result:** Both panes show live JSON validity and field counts offline.

### Step 2: Run Contract Harness & Inspect the Wire Bridge
- **UI Control:** Run Button (#run / Ctrl+Enter) & Consumer ⟷ Provider Bridge
- **How to do it:** Inspect the Endpoint Protocol header (`POST /v1/payouts`), diff-class counters (`Breaking`, `Type Break`, `Enum Narrowed`, `Drift`), and color-coded wire lanes showing exact dropped enum chips and unreferenced rename candidates.
- **Expected result:** Every consumer-breaking payload change is isolated without needing a hosted Pact broker.

### Step 3: Filter Breaking Paths & Copy PR Comment
- **UI Control:** Breaking Only Pill & Copy PR Summary Button
- **How to do it:** Click **Breaking Only** to hide safe additive fields, expand any row for wire diagnostics, or click **Copy PR Summary** for a ready-to-paste Markdown table.
- **Expected result:** Clean pull-request review comment ready in one click.

### Step 4: Export Contract Verification Receipt
- **UI Control:** Export JSON (#result [data-export-json])
- **How to do it:** Click **Export JSON** to download `t131-receipt.json` documenting every checked path and compatibility gate.
- **Expected result:** Brokerless local contract proof saved for release audit.


---

## 🎛️ UI Controls, Shortcuts & Standard Parameters

| Control / Shortcut | Selector / Hook | What It Does |
| --- | --- | --- |
| **Scenario Presets** | `#preset-bar [data-preset]` | One-click seeded fault scenario vs clean `Ready` baseline scenario. |
| **Local File Import** | `.file-drop input[type="file"]` | Loads local JSON/XML/text evidence directly in browser memory via `FileReader`. |
| **Input Editor** | `#fields` | Paste or edit trace/schema/register payloads with live validation. |
| **Load Sample** | `#load-sample` | Restores the canonical seeded verification sample (`sample.json`). |
| **Run Analysis** | `#run` or `Ctrl+Enter` | Executes the deterministic `Tool.run(input)` engine locally. |
| **Interactive Domain Panel** | `#result [data-domain-panel="T131"]` | Bespoke visual breakdown (waterfall / tree diff / swimlanes / blast-radius / wire bridge / radar). |
| **Severity Filters** | `#result .sev-filter-bar` | Filter findings by `ALL`, `CRITICAL`, `HIGH`, `MEDIUM`, or `LOW`. |
| **Export Signed JSON Receipt** | `#result [data-export-json]` | Downloads `t131-receipt.json` with schema `500-standalone-v3-receipt`. |
| **Clear** | `#clear` | Clears all input fields and resets validation state. |

---

## 🧪 Concrete Example: Input → Engine → Verified Output

| Stage | Summary | Details |
| --- | --- | --- |
| **1. Raw Input** | **consumer-payouts.json vs provider-payouts.json (POST /v1/payouts)** | Provider changes HTTP `201 -> 200`, adds mandatory `idempotencyKey`, renames `payoutId -> id`, mutates `amountCents` from `number -> string`, and drops enum `failed`. |
| **2. On-Device Engine** | **Deterministic Zero-Dependency Core (`logic.js`)** | Brokerless JSON contract engine evaluates HTTP status drift, required request keys, dropped response fields, wire type mutations, and enum narrowing deterministically. |
| **3. Verified Output** | **Consumer ⟷ Provider Wire Bridge + Copyable PR Summary + JSON Receipt** | Case Gate: Blocked · 5 Breaking Diffs · Unreferenced provider field `Res.id` flagged for rename check. |

```text
GATE: BLOCKED | POST /v1/payouts | Req.idempotencyKey: BREAKING | Res.payoutId: MISSING | Res.amountCents: number->string
```

<details>
<summary>View canonical sample payload (<code>sample.json</code>)</summary>

```json
{
  "before": "{\n  \"endpoint\": \"POST /v1/payouts\",\n  \"expectedStatus\": 201,\n  \"requestSent\": [\n    \"accountId\",\n    \"amountCents\"\n  ],\n  \"responseRequired\": {\n    \"payoutId\": \"string\",\n    \"amountCents\": \"number\",\n    \"state\": \"enum:queued|settled|failed\"\n  }\n}",
  "after": "{\n  \"endpoint\": \"POST /v1/payouts\",\n  \"status\": 200,\n  \"requestRequired\": [\n    \"accountId\",\n    \"amountCents\",\n    \"idempotencyKey\"\n  ],\n  \"responseFields\": {\n    \"id\": \"string\",\n    \"amountCents\": \"string\",\n    \"state\": \"enum:queued|settled\"\n  }\n}"
}
```

</details>

---

## 💡 Pro Tips & CI Workflows

- 💡 Click any wire-bridge row to expand inline diagnosis details explaining why the wire mutation breaks consumers.
- 💡 Check the **Unreferenced Provider Field(s)** strip right beneath the bridge to immediately spot silent field renames (e.g. `payoutId` → `id`).
- 💡 Require `./logic.js` in monorepo or multi-repo CI jobs for sub-10ms contract verification with zero SaaS tokens.

---

## 🚀 Local Self-Hosting & Zero-Dependency Node API

No build step, no `npm install`, and zero runtime dependencies required:

```bash
git clone https://github.com/Kayforkind/NavigatorsLab-Contract-Harness.git
cd NavigatorsLab-Contract-Harness

# Run the deterministic unit test suite
npm test

# Launch local standalone server (http://127.0.0.1:5000)
npm start
```

Use the exact same deterministic engine programmatically in Node CI scripts:

```js
const { SPEC, run } = require('./logic.js');
const sample = require('./sample.json');

const report = run(sample.input);
console.log(report.case.gate, report.metrics);
// Exit non-zero in CI if Blocked:
if (report.case.gate === 'Blocked') process.exit(1);
```

---

## 🔒 Private by Design & Security Guarantees

- **100% On-Device:** All processing happens in your browser tab or local Node process. Nothing is uploaded, logged, or sent over the network.
- **Strict Content Security Policy (CSP):** Zero inline scripts, zero external CDNs, zero trackers, zero cookies.
- **Cleanroom E2E Verified:** Tested in headless Chromium for zero console errors, zero external network requests, desktop & mobile responsive layouts, and safe HTTP headers.
- **MIT Open Source:** Inspect every line in [`logic.js`](./logic.js) and [`assets/app.js`](./assets/app.js). See [`LICENSE`](./LICENSE), [`NOTICE`](./NOTICE), [`CONTRIBUTING.md`](./CONTRIBUTING.md), and [`SECURITY.md`](./SECURITY.md).

---

## 🗂️ NavigatorsLab Open-Source Dev & QA Wave 1 Suite

| Tool | What It Solves | Live App | GitHub |
| --- | --- | --- | --- |
| 🛰️ **Playwright Trace Forensics** | Pinpoint pre-hydration dead clicks, brittle selectors & 5xx trace waterfalls locally | [Open](https://navigatorslab.com/Playwright-Trace-Forensics) | [Repo](https://github.com/Kayforkind/NavigatorsLab-Playwright-Trace-Forensics) |
| ♿ **A11y Tree Diff** | Catch stripped accessible names, role demotions & keyboard lockouts before deploy | [Open](https://navigatorslab.com/A11y-Tree-Diff) | [Repo](https://github.com/Kayforkind/NavigatorsLab-A11y-Tree-Diff) |
| 🔐 **Webhook Idempotency** | Block double-billing retries, 300s timestamp skew breaches & stale event overwrites | [Open](https://navigatorslab.com/Webhook-Idempotency) | [Repo](https://github.com/Kayforkind/NavigatorsLab-Webhook-Idempotency) |
| 🏗️ **Migration Rig** | Catch ACCESS EXCLUSIVE write locks, checksum drift & broken DB rollbacks offline | [Open](https://navigatorslab.com/Migration-Rig) | [Repo](https://github.com/Kayforkind/NavigatorsLab-Migration-Rig) |
| 📐 **Contract Harness** | Brokerless consumer-vs-provider JSON contract verifier for breaking renames & enums | [Open](https://navigatorslab.com/Contract-Harness) | [Repo](https://github.com/Kayforkind/NavigatorsLab-Contract-Harness) |
| 📡 **Flake Radar** | Expose retry-masked CI flakes, compute transition entropy & enforce quarantine SLAs | [Open](https://navigatorslab.com/Flake-Radar) | [Repo](https://github.com/Kayforkind/NavigatorsLab-Flake-Radar) |
| 📖 **Contract Harness Guide** | Full 4-step workflow guide, specs & conceptual architecture | [Guide](https://navigatorslab.com/apps/contract-harness/) | [Repo](https://github.com/Kayforkind/NavigatorsLab-Contract-Harness) |
| 🧭 **All 29 NavigatorsLab Tools** | Explore all Dev & QA sandboxes, privacy utilities & studios | [Catalog](https://navigatorslab.com/#catalog) | [Repo](https://github.com/Kayforkind/NavigatorsLab-Tools) |

## What's New in v3.5.0

- Native zero-dep OpenAPI 3.0/3.1 `.yaml`/`.json` pair diffing (`$ref`/`allOf`), absorbed `T140` MSW/JSON mock fixture drift auditing, OASIS SARIF `2.1.0` export, and PR Markdown summary.
- Compatible with local zero-dependency CLI (`--sarif`, `--md`) and MCP stdio server.
