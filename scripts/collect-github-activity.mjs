#!/usr/bin/env node
/**
 * Collects merged PRs and GitHub Releases across Community Wolf, Namola, and Buzzer
 * repositories listed in sources.json using the GitHub CLI (`gh`).
 *
 * Queries are chunked by calendar month so high-volume repositories (>200 PRs)
 * are never silently truncated. Outputs stay local in `.changelog-work/` (gitignored).
 *
 * Usage:
 *   node scripts/collect-github-activity.mjs --since 2026-03-28 --until 2026-12-09
 *   node scripts/collect-github-activity.mjs --since 2026-12-01 --until 2026-12-09 --pillar outpost
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = {
    since: null,
    until: new Date().toISOString().slice(0, 10),
    pillar: null,
    out: path.join(ROOT, ".changelog-work", "digest.json"),
  };

  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === "--since" && v) {
      args.since = v;
      i++;
    } else if (k === "--until" && v) {
      args.until = v;
      i++;
    } else if (k === "--pillar" && v) {
      args.pillar = v;
      i++;
    } else if (k === "--out" && v) {
      args.out = path.isAbsolute(v) ? v : path.resolve(ROOT, v);
      i++;
    }
  }

  if (!args.since) {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    args.since = d.toISOString().slice(0, 10);
  }

  return args;
}

function monthSlices(sinceStr, untilStr) {
  const slices = [];
  let cursor = new Date(`${sinceStr}T00:00:00Z`);
  const end = new Date(`${untilStr}T23:59:59Z`);

  while (cursor <= end) {
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth();
    const monthEnd = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59));
    const sliceEnd = monthEnd < end ? monthEnd : end;

    slices.push({
      month: `${y}-${String(m + 1).padStart(2, "0")}`,
      start: cursor.toISOString().slice(0, 10),
      end: sliceEnd.toISOString().slice(0, 10),
    });

    cursor = new Date(Date.UTC(y, m + 1, 1, 0, 0, 0));
  }

  return slices;
}

function runGh(ghArgs) {
  try {
    const out = execFileSync("gh", ghArgs, {
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return JSON.parse(out || "[]");
  } catch (err) {
    const msg = err.stderr ? err.stderr.toString() : err.message;
    console.warn(`  [warn] gh ${ghArgs.slice(0, 4).join(" ")}: ${msg.trim()}`);
    return [];
  }
}

function fetchRepoActivity(repo, slices, sinceStr, untilStr) {
  const seenPrs = new Map();

  for (const slice of slices) {
    const prs = runGh([
      "pr",
      "list",
      "-R",
      repo,
      "--state",
      "merged",
      "--search",
      `merged:${slice.start}..${slice.end}`,
      "--limit",
      "200",
      "--json",
      "number,title,mergedAt,labels",
    ]);

    if (prs.length >= 200) {
      console.warn(
        `  [warn] ${repo} hit 200 PR cap in ${slice.month} (${slice.start}..${slice.end})`
      );
    }

    for (const pr of prs) {
      if (!seenPrs.has(pr.number)) {
        seenPrs.set(pr.number, {
          number: pr.number,
          title: pr.title,
          mergedAt: pr.mergedAt,
          month: (pr.mergedAt || "").slice(0, 7) || slice.month,
          labels: (pr.labels || []).map((l) => l.name),
        });
      }
    }
  }

  const releasesRaw = runGh([
    "release",
    "list",
    "-R",
    repo,
    "--limit",
    "50",
    "--json",
    "tagName,name,publishedAt",
  ]);

  const releases = releasesRaw.filter((r) => {
    const d = (r.publishedAt || "").slice(0, 10);
    return d >= sinceStr && d <= untilStr;
  });

  return {
    repo,
    prs: Array.from(seenPrs.values()).sort((a, b) =>
      a.mergedAt.localeCompare(b.mergedAt)
    ),
    releases,
  };
}

function main() {
  const args = parseArgs(process.argv);
  const sourcesPath = path.join(ROOT, "sources.json");
  const sources = JSON.parse(fs.readFileSync(sourcesPath, "utf8"));
  const slices = monthSlices(args.since, args.until);

  console.log(
    `Collecting GitHub activity from ${args.since} to ${args.until} across ${slices.length} month slice(s)...`
  );

  const targets = [];
  for (const [pillarSlug, pillarDef] of Object.entries(sources.pillars)) {
    if (args.pillar && args.pillar !== pillarSlug) continue;
    if (Array.isArray(pillarDef.repos)) {
      for (const repo of pillarDef.repos) {
        targets.push({ pillar: pillarSlug, lab: null, repo });
      }
    }
    if (pillarDef.labs) {
      for (const [labName, repos] of Object.entries(pillarDef.labs)) {
        for (const repo of repos) {
          targets.push({ pillar: pillarSlug, lab: labName, repo });
        }
      }
    }
  }

  const results = [];
  for (const t of targets) {
    process.stdout.write(`  Fetching ${t.repo}... `);
    const activity = fetchRepoActivity(t.repo, slices, args.since, args.until);
    console.log(`${activity.prs.length} PRs, ${activity.releases.length} releases`);
    results.push({ ...t, ...activity });
  }

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  const payload = {
    generatedAt: new Date().toISOString(),
    since: args.since,
    until: args.until,
    results,
  };
  fs.writeFileSync(args.out, JSON.stringify(payload, null, 2), "utf8");

  // Also emit a compact Markdown digest grouped by pillar -> lab -> month -> repo
  const mdPath = args.out.replace(/\.json$/i, "") + ".md";
  const lines = [
    `# GitHub Activity Digest (${args.since} to ${args.until})`,
    `Generated: ${payload.generatedAt}`,
    "",
  ];

  const grouped = new Map();
  for (const item of results) {
    const groupKey = item.lab ? `${item.pillar} :: ${item.lab}` : item.pillar;
    if (!grouped.has(groupKey)) grouped.set(groupKey, []);
    grouped.get(groupKey).push(item);
  }

  for (const [groupKey, repoItems] of grouped.entries()) {
    const totalPrs = repoItems.reduce((acc, r) => acc + r.prs.length, 0);
    lines.push(`## ${groupKey} (${totalPrs} merged PRs)`, "");

    const byMonth = new Map();
    for (const r of repoItems) {
      for (const pr of r.prs) {
        if (!byMonth.has(pr.month)) byMonth.set(pr.month, new Map());
        const monthRepos = byMonth.get(pr.month);
        if (!monthRepos.has(r.repo)) monthRepos.set(r.repo, []);
        monthRepos.get(r.repo).push(pr);
      }
    }

    const months = Array.from(byMonth.keys()).sort();
    for (const month of months) {
      const monthRepos = byMonth.get(month);
      let monthTotal = 0;
      for (const prs of monthRepos.values()) monthTotal += prs.length;
      lines.push(`### ${month} (${monthTotal} PRs)`, "");
      for (const [repoName, prs] of monthRepos.entries()) {
        lines.push(`#### ${repoName} (${prs.length})`);
        for (const pr of prs) {
          lines.push(`- [${pr.mergedAt.slice(0, 10)}] #${pr.number} ${pr.title}`);
        }
        lines.push("");
      }
    }
  }

  fs.writeFileSync(mdPath, lines.join("\n"), "utf8");
  console.log(`\nWrote JSON: ${path.relative(ROOT, args.out)}`);
  console.log(`Wrote Markdown: ${path.relative(ROOT, mdPath)}`);
}

main();
