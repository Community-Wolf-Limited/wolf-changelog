---
name: group-changelog-authoring
description: >-
  Author, backfill, and audit public Community Wolf Group Changelog entries and PR descriptions across Outpost, Namola, Buzzer, and Community Wolf Labs while strictly generalising third-party brands, security partners, advertising platforms, and internal stack names. Use whenever creating, updating, or reviewing wolf-changelog MDX files, release notes, or changelog PRs.
---

# Community Wolf Group Changelog Authoring

Use this skill whenever writing, backfilling, editing, or reviewing entries or PRs for `wolf-changelog` (`https://changelog.communitywolf.com`).

## 1. Audience, Scope & Worktree Rules

- **Audience:** Strictly **public** (investors, partners, prospective customers, and press).
- **Content:** Purely **product and engineering milestones** explaining **what moved and why** — never raw commit logs, commercial deals, customer contracts, grant bids, or fundraising/investor-portal work.
- **Worktrees:** Make edits only in a dedicated `wolf-changelog` worktree. Keep all `*-brain` and product repositories read-only.

## 2. Pillar Taxonomy

Every entry lives under `changelog/<pillar>/`:

- `outpost/` — **Outpost** (operations platform, guard field apps, body-worn telemetry, command tools)
- `namola/` — **Namola** (consumer and family personal safety apps, emergency response, subscriptions)
- `buzzer/` — **Buzzer** (community and organisational safety networks, control-room platform)
- `labs/` — **Community Wolf Labs** (foundational R&D; requires `lab:` in frontmatter):
  - `lab: "Risk Intelligence"` — Risk intelligence, scoring, forecasting, and developer APIs
  - `lab: "Spatial Intelligence"` — 4D site reconstruction, visual positioning, and spatial capture R&D
  - *(Any future Lab added to `sources.json`)*

**Graduation rule:** Foundational capabilities live under `labs/`. When a Labs capability ships inside a product surface, record that integration as a milestone in the receiving product pillar (`outpost`, `namola`, or `buzzer`).

## 3. Core Rule: Generalise, Don't Name

Never expose third-party brands, security/response partners, advertising platforms, hardware vendors, cloud/ML vendors, or internal identifiers in public entries or PR text. Replace specific names with clear, generalised capability terms.

### Allowed vs Forbidden Names

- **Allowed:**
  - Community Wolf's own public product/group names: `Community Wolf`, `Outpost`, `Namola`, `Buzzer`, `Community Wolf Labs`, `Risk`, `Spatial Intelligence`.
  - Broad consumer OS/distribution platforms **only** when describing a user-facing platform capability: `iOS`, `Android`, `WhatsApp`, `Telegram`, `App Store`, `Google Play`, `Huawei`.
- **Forbidden (must ALWAYS be generalised):**
  - Security, alarm, dispatch, or commercial partners
  - Customer, insurer, retail, or pilot counterparty names
  - Advertising, attribution, or marketing analytics platforms
  - Payment processors, CRM, messaging/OTP, or subscription vendors
  - Hardware manufacturers, camera/button model SKUs, or streaming servers
  - Cloud providers, container/orchestration platforms, CI/CD runners, or IaC tools
  - Databases, ORMs, SDK package names, ML model/library names, or public dataset sources
  - Internal repo names, API route paths, internal route URLs, or internal field/metric identifiers
  - Grant applications, R&D tax claims, or investor portal/fundraising updates

### Canonical Generalisation Table

| Specific Term / Category | Use This Generalised Phrasing |
|---|---|
| Named security/alarm/dispatch partner | `security partner`, `armed and medical response partner`, `response network` |
| Named home alarm / monitoring platform | `connected home alarm panels`, `Home Security alarm-panel integration` |
| Named ad network / attribution SDK | `advertising platform`, `install attribution`, `conversion tracking` |
| Named payment gateway / billing vendor | `payment gateway`, `subscription billing platform`, `app-store billing` |
| Named CRM / email / OTP provider | `CRM integration`, `automated messaging`, `OTP delivery provider` |
| Named bodycam / beacon / button vendor or SKU | `4G body-worn cameras`, `wearable panic button`, `hardware panic pendant` |
| Named cloud / cluster / IaC / CI vendor | `managed serverless cloud`, `self-hosted CI runners`, `infrastructure-as-code` |
| Named DB / cache / ORM / crash/error tool | `database`, `distributed rate limiter`, `mobile crash reporting` |
| Named map data / LiDAR source | `public map data`, `open spatial infrastructure`, `public elevation LiDAR` |
| Named CV/VLM/OCR/segmentation model or lib | `automated on-device PII redaction`, `real-time object detection`, `promptable visual segmentation` |
| Internal route, metric, or schema field | Describe the capability (`GPS lock quality`, `saved-place limits`, `Command Center`) |

> **PR parity rule:** Apply this exact same generalisation standard to the **GitHub PR title and description** on the public `wolf-changelog` repository — never leak scrubbed vendor or partner names in the PR summary.

## 4. Authoring & Verification Workflow

1. **Collect activity** (output stays in gitignored `.changelog-work/`):
   ```bash
   npm run changelog:collect -- --since YYYY-MM-DD --until YYYY-MM-DD
   ```
2. **Synthesise "what moved and why":** Cross-reference `.changelog-work/*.md` with read-only `wolf-brain`, `namola-brain`, and `buzzer-brain` logs. Group related changes into outcome-focused `## Highlights` bullets in **UK English** (`organisation`, `normalise`, `colour`, `licence`).
3. **Frontmatter:**
   ```yaml
   ---
   title: "Clear, outcome-focused milestone title"
   description: "One or two sentences explaining what moved and why it matters."
   date: "YYYY-MM-DD"
   tags: ["Operations", "Telemetry"]
   period: "Weekly Update" # or "Monthly Milestone"
   weight: 3               # Required: 1..5 for weekly updates, 1..10 for monthly rollups
   lab: "Risk Intelligence" # Required inside changelog/labs/
   ---
   ```
   - **Weight rubric:** Use `1–5` for weekly entries (`1` polish/fixes, `2` incremental feature, `3` significant feature wave, `4` major capability release, `5` flagship launch) and `1–10` for full-month historical rollups. Never print raw `weight` numbers in public prose.
4. **Self-audit before verifying:**
   - Scan every proper noun and every `` `backticked` `` term in new/edited MDX files and PR text against the Canonical Generalisation Table.
   - If you encounter a new vendor, partner, or internal term not yet caught by `scripts/verify-core-changelogs.mjs`, add it to `RESTRICTED_PATTERNS` in `scripts/verify-core-changelogs.mjs`.
5. **Run verification gates (both must exit `0`):**
   ```bash
   npm run changelog:verify-core
   npm run build
   ```

## 5. Before / After Examples

- **Security / alarm partner:**
  - ❌ *Bad:* `Released Watch Manager Home Security with auto-routed Aura dispatch.`
  - ✅ *Good:* `Released connected home alarm-panel integration with automated armed and medical response partner dispatch.`
- **Advertising / analytics platform:**
  - ❌ *Bad:* `Added TikTok App Events SDK, Apple Search Ads attribution, and Crashlytics fixes.`
  - ✅ *Good:* `Added advertising platform conversion tracking, iOS install attribution, and mobile stability fixes.`
- **Cloud / ML stack:**
  - ❌ *Bad:* `Migrated to Cloud Run with Terraform, GKE runners, RapidOCR plate blur, and SAM 2.1.`
  - ✅ *Good:* `Migrated to managed serverless cloud with infrastructure-as-code, self-hosted CI runners, automated on-device PII redaction, and promptable visual segmentation.`
