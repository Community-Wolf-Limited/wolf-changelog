# Community Wolf Group Changelog

Public velocity record for **Community Wolf** (`https://changelog.communitywolf.com`), tracking product and engineering milestones across:

- **Outpost** — Operations platform, guard field apps, body-worn telemetry, and command tools
- **Namola** — Consumer and family personal safety apps, emergency response, and subscriptions
- **Buzzer** — Community and organisational safety networks and control-room infrastructure
- **Community Wolf Labs** — Foundational R&D in **Risk Intelligence** and **Spatial Intelligence**

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Updating the Changelog from GitHub

Tracked repositories across `Community-Wolf-Limited`, `namola-app`, and `Buzzer-Community` are configured in `sources.json` (private investor, brain, and internal-only repos are explicitly excluded).

```bash
# 1. Collect merged PRs and releases across all 3 GitHub orgs into .changelog-work/ (gitignored)
npm run changelog:collect -- --since 2026-12-01 --until 2026-12-09

# 2. Author or update MDX entries under changelog/{outpost,namola,buzzer,labs}/
#    See CHANGELOG_INSTRUCTIONS.md for frontmatter, Labs tags, and public redaction rules.

# 3. Validate structure, media references, and public redaction lint
npm run changelog:verify-core

# 4. Verify production build
npm run build
```

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Content**: Fumadocs MDX
- **Styling**: Tailwind CSS v4 + Wolf Design System tokens
- **TypeScript**: Strict type checking
