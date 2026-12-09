#!/usr/bin/env node
/**
 * Validates the 4-pillar Community Wolf Group Changelog:
 *  1. Only allowed pillar directories exist under changelog/ (outpost, namola, buzzer, labs).
 *  2. Each pillar has _meta.json and at least one .mdx entry.
 *  3. Frontmatter contains required title, description, date (YYYY-MM-DD), and `lab` on labs/*.mdx.
 *  4. Every frontmatter `images` item exists in public/changelog/<pillar>/images/.
 *  5. Public redaction lint on all entries dated >= 2026-04-01 (no partner/deal/grant/internal leaks).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CHANGELOG = path.join(ROOT, "changelog");
const PUBLIC_CHANGELOG = path.join(ROOT, "public", "changelog");

const ALLOWED_PILLARS = ["outpost", "namola", "buzzer", "labs"];
const PUBLIC_LINT_CUTOFF = "2026-04-01";

const sourcesPath = path.join(ROOT, "sources.json");
const sources = JSON.parse(fs.readFileSync(sourcesPath, "utf8"));
const ALLOWED_LABS = Object.keys(sources?.pillars?.labs?.labs || {});

const RESTRICTED_PATTERNS = [
  { label: "customer/partner name", re: /\b(king\s+price|porcupine|roam\s*&\s*root|rivr|tracker|caplia|aura|watch\s+manager|shelleyes|mediamtx|lingbot|zoho|twilio|payfast|paystack|superwall|cuedesk|mailchimp|simcontrol|mylifeline|shoprite|spar|tracelet)\b/i },
  { label: "grant/funding bid", re: /\b(grantify|sovereign\s+ai|flexigrant|hmrc|seed\s+deck|fundrais|investor\s+portal)\b/i },
  { label: "private repo/infra identifier", re: /\b(wolf-server|wolf-enterprise-frontend|wolf-sia-platform|api-v2|mongodb|postgres|prisma|cloud\s+run|gke|terraform|crashlytics|rapidocr|rt-detr|environment\s+agency|swagger|expo|apple\s+search\s+ads|wolf-hours-v1|gpsStatus|hdop|maxPlaces)\b/i },
  { label: "API/internal route path", re: /(^|[\s`"'(])(\/api\/|\/enterprise\/)[a-z0-9_-]*/i },
];

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const fm = {};
  const lines = match[1].split(/\r?\n/);
  for (const line of lines) {
    const kv = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let val = kv[2].trim();
    if (val.startsWith("[") && val.endsWith("]")) {
      try {
        fm[key] = JSON.parse(val);
      } catch {
        fm[key] = val;
      }
    } else if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      fm[key] = val.slice(1, -1);
    } else {
      fm[key] = val;
    }
  }
  return { fm, body: content.slice(match[0].length) };
}

let failed = false;

// 1. Ensure no unexpected folders exist under changelog/
const dirEntries = fs.readdirSync(CHANGELOG, { withFileTypes: true });
for (const entry of dirEntries) {
  if (!entry.isDirectory()) {
    console.error(`unexpected file in changelog/: ${entry.name}`);
    failed = true;
    continue;
  }
  if (!ALLOWED_PILLARS.includes(entry.name)) {
    console.error(`unexpected pillar folder in changelog/: ${entry.name}`);
    failed = true;
  }
}

// 2. Validate each pillar
for (const slug of ALLOWED_PILLARS) {
  const dir = path.join(CHANGELOG, slug);
  if (!fs.existsSync(dir)) {
    console.error(`missing pillar directory: changelog/${slug}`);
    failed = true;
    continue;
  }

  const metaPath = path.join(dir, "_meta.json");
  if (!fs.existsSync(metaPath)) {
    console.error(`missing: ${path.relative(ROOT, metaPath)}`);
    failed = true;
  }

  const mdxFiles = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx") && f !== "index.mdx")
    .sort();

  if (mdxFiles.length === 0) {
    console.error(`no MDX entries in changelog/${slug}/`);
    failed = true;
    continue;
  }

  let recentCount = 0;

  for (const file of mdxFiles) {
    const filePath = path.join(dir, file);
    const rel = path.relative(ROOT, filePath);
    const content = fs.readFileSync(filePath, "utf8");
    const parsed = parseFrontmatter(content);

    if (!parsed) {
      console.error(`${rel}: missing or malformed YAML frontmatter`);
      failed = true;
      continue;
    }

    const { fm } = parsed;
    for (const req of ["title", "description", "date"]) {
      if (!fm[req] || typeof fm[req] !== "string" || !fm[req].trim()) {
        console.error(`${rel}: missing required frontmatter field '${req}'`);
        failed = true;
      }
    }

    if (fm.date && !/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) {
      console.error(`${rel}: invalid date '${fm.date}' (expected YYYY-MM-DD)`);
      failed = true;
    }

    if (slug === "labs") {
      if (!fm.lab || typeof fm.lab !== "string") {
        console.error(`${rel}: labs entries must specify 'lab' frontmatter`);
        failed = true;
      } else if (!ALLOWED_LABS.includes(fm.lab)) {
        console.error(`${rel}: unexpected lab '${fm.lab}' (expected one of: ${ALLOWED_LABS.join(", ")})`);
        failed = true;
      }
    }

    if (fm.weight !== undefined) {
      const wNum = typeof fm.weight === "string" && /^\d+$/.test(fm.weight) ? Number(fm.weight) : NaN;
      if (!Number.isInteger(wNum) || wNum < 1 || wNum > 10) {
        console.error(`${rel}: invalid 'weight' '${fm.weight}' (expected integer 1..10)`);
        failed = true;
      }
    }

    if (Array.isArray(fm.images)) {
      for (const img of fm.images) {
        const imgPath = path.join(PUBLIC_CHANGELOG, slug, "images", img);
        if (!fs.existsSync(imgPath)) {
          console.error(`${rel}: missing image file public/changelog/${slug}/images/${img}`);
          failed = true;
        }
      }
    }

    if (fm.date && fm.date >= PUBLIC_LINT_CUTOFF) {
      recentCount++;
      const wRaw = fm.weight;
      const wNum = typeof wRaw === "string" && /^\d+$/.test(wRaw) ? Number(wRaw) : NaN;
      if (!Number.isInteger(wNum) || wNum < 1 || wNum > 10) {
        console.error(
          `${rel}: entries since ${PUBLIC_LINT_CUTOFF} must specify integer 'weight' (1..10)`
        );
        failed = true;
      }
      for (const rule of RESTRICTED_PATTERNS) {
        const m = content.match(rule.re);
        if (m) {
          console.error(
            `${rel}: public redaction check failed (${rule.label}: "${m[0].trim()}")`
          );
          failed = true;
        }
      }
    }
  }

  console.log(
    `ok  ${slug} (${mdxFiles.length} total entries, ${recentCount} since ${PUBLIC_LINT_CUTOFF})`
  );
}

if (failed) {
  process.exit(1);
}
console.log("verify-core-changelogs: all checks passed.");
