#!/usr/bin/env node
// Copy guard for every tracked file in this public repo. Each rule is an error class a docs sweep has missed before.
// Run from the repo root: node scripts/check-copy.mjs
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const RULES = [
  {
    id: "bare-npx",
    why: "No unscoped agt-resolve package exists on npm. Use `npx -p @agtnames/resolver agt-resolve`.",
    re: /npx (?:-y )?agt-resolve\b/,
  },
  {
    id: "vendor-name",
    why: "Public files never name the upstream registry vendor. Say the legacy registry or Registry v1.",
    re: /freename/i,
  },
  {
    id: "old-a2a-path",
    why: "The A2A agent card lives at /.well-known/agent-card.json.",
    re: /\/\.well-known\/agent\.json/,
    // The frozen v1 spec predates the rename. The CLI probe tries agent.json only as a legacy fallback.
    allow: ["spec/agt-manifest-v1.md", "packages/cli/src/probe.ts"],
  },
];

const SKIP = /(^|\/)(package-lock\.json|dist\/)|\.(png|jpe?g|gif|webp|ico|woff2?)$|^scripts\/check-copy\.mjs$/;
const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter((f) => f && !SKIP.test(f));

const hits = [];
for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  for (const rule of RULES) {
    if (rule.allow?.includes(file)) continue;
    lines.forEach((line, i) => { if (rule.re.test(line)) hits.push(`${file}:${i + 1} [${rule.id}] ${line.trim().slice(0, 100)}`); });
  }
}

if (hits.length) {
  console.error(hits.join("\n"));
  console.error(`\n${hits.length} copy guard hit(s).`);
  for (const rule of RULES) console.error(`- ${rule.id}: ${rule.why}`);
  process.exit(1);
}
console.log(`copy guard ok: ${files.length} files, ${RULES.length} rules`);
