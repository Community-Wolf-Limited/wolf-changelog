# Changelog Entry Creation Guide

This repository powers the public **Community Wolf Group Changelog** (`https://changelog.communitywolf.com`), recording product and engineering velocity across the entire group: **what moved and why**.

> **Agent Skill:** AI agents authoring or reviewing entries must follow [group-changelog-authoring](.agents/skills/group-changelog-authoring/SKILL.md), which enforces generalising all third-party partners, advertising/analytics platforms, vendors, and internal stack names.

## Pillar Taxonomy

Entries live under `changelog/<pillar>/`:

- `changelog/outpost/` — **Outpost** (operations platform, guard field apps, body-worn telemetry, command tools, WhatsApp/Telegram field gateways)
- `changelog/namola/` — **Namola** (consumer and family personal safety apps, emergency dispatch, subscription platform)
- `changelog/buzzer/` — **Buzzer** (community and organisational safety networks, control-room operations, platform services)
- `changelog/labs/` — **Community Wolf Labs** (foundational R&D, requiring `lab:` in frontmatter):
  - `lab: "Risk Intelligence"` — Risk intelligence, scoring, forecasting, and developer APIs (formerly SIA)
  - `lab: "Spatial Intelligence"` — 4D site reconstruction, spatial capture, and mapping R&D

> As capabilities developed in Labs graduate into product surfaces, those integrations are recorded in the receiving product pillar's milestones.

## Security & Public-Audience Guidelines

Assume the reader is public: investors, partners, prospective customers, and press. Entries must focus purely on **product and engineering milestones**.

**Never include in changelog entries:**
- Customer, partner, or commercial counterparty names, deal terms, MOUs, or pilot agreements
- Grant applications, R&D tax claims, or fundraising / investor portal details
- Internal repository names, API route paths, database technologies/schemas, or internal architecture secrets
- Named third-party response vendors or confidential infrastructure providers (use generic phrasing such as *"armed and medical response dispatch"* or *"response network partners"*)

`npm run changelog:verify-core` enforces automated redaction checks on all entries dated `2026-04-01` and later.

## File Naming & Cadence

- **Weekly cadence** (current): `YYYY-MM-DD.mdx` (or `YYYY-MM-DD-risk.mdx` / `YYYY-MM-DD-spatial-intelligence.mdx` inside `changelog/labs/`).
- **Monthly milestone chapters** (historical rollups): `YYYY-MM-DD.mdx` at month-end.

## MDX Frontmatter

```yaml
---
title: "Clear, outcome-focused milestone title"
description: "One or two sentences explaining what moved and why it matters."
date: "YYYY-MM-DD"
tags: ["Operations", "Mobile", "Telemetry"]
period: "Weekly Update" # or "Monthly Milestone"
weight: 3               # Required: 1..5 for weekly updates, 1..10 for monthly rollups
lab: "Risk Intelligence" # Required inside changelog/labs/ ("Risk Intelligence" or "Spatial Intelligence")
images: ["demo.png"]    # Optional: files in public/changelog/<pillar>/images/
---
```

### Weight Rubric (`weight`)
- **Weekly updates (`1–5`):** `1` = polish/fixes, `2` = incremental feature, `3` = significant feature wave, `4` = major capability release, `5` = flagship platform launch.
- **Monthly milestone rollups (`1–10`):** Scaled proportionally across the full month's shipped product shift (`1–2` = quiet maintenance month, `5–7` = strong multi-feature month, `8–10` = flagship platform-shift month).
- Used internally by the visual **Shipping Velocity** swimlane and momentum curve; never print raw numeric scores in prose.

## GitHub-Driven Workflow

1. Tracked repositories across `Community-Wolf-Limited`, `namola-app`, and `Buzzer-Community` are listed in `sources.json`.
2. Collect merged PRs and releases into `.changelog-work/` (gitignored):

```bash
npm run changelog:collect -- --since 2026-12-01 --until 2026-12-09
```

3. Synthesise the digest (paired with product context from the Brain repos) into concise, public-safe MDX entries.
4. Validate schema, media paths, and public redaction rules, then verify the Next.js build:

```bash
npm run changelog:verify-core
npm run build
```
