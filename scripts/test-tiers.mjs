#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Dermot O'Brien
// SPDX-License-Identifier: Apache-2.0

/**
 * Tests for capability tiers in the work skill (DD-19): yaml-lite.mjs against the yaml package,
 * done.mjs, and the tier findings in check.mjs.
 * node --test scripts/test-tiers.mjs
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { parseYaml, YamlLiteError } from "../skills/work/bin/yaml-lite.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BIN = path.join(ROOT, "skills", "work", "bin");

function yamlFiles(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".git")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yamlFiles(p, out);
    else if (/\.ya?ml$/.test(e.name) && statSync(p).size < 2_000_000) out.push(p);
  }
  return out;
}

test("yaml-lite reads every YAML file in this repository as the yaml package does", () => {
  const files = yamlFiles(ROOT);
  assert.ok(files.length > 5);
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    let want;
    try {
      want = JSON.parse(JSON.stringify(parse(text)));
    } catch {
      continue;
    }
    assert.deepEqual(parseYaml(text), want, path.relative(ROOT, f));
  }
});

test("yaml-lite folds scalars and reads flow collections and quotes", () => {
  const text = [
    "a: plain # comment",
    "b: 'it''s #1'",
    'c: "line one',
    '  line two \\"q\\""',
    "d: >-",
    "  folded one",
    "  folded two",
    "",
    "    kept indented",
    "  after",
    "e: |",
    "  literal",
    "  block",
    "f: [one, 'two, three', {k: v}]",
    "g:",
    "  - id: x",
    "    n: 3",
    "  - [1, 2]",
    "h: ~",
    "i: true",
  ].join("\n");
  assert.deepEqual(parseYaml(text), JSON.parse(JSON.stringify(parse(text))));
  assert.throws(() => parseYaml("a: &anchor 1\nb: *anchor\n"), YamlLiteError);
});

function workspace(progress) {
  const root = mkdtempSync(path.join(tmpdir(), "tiers-test-"));
  const dir = path.join(root, "change", "work-items", "WI-021-sample");
  mkdirSync(dir, { recursive: true });
  mkdirSync(path.join(root, "change", "initiatives"), { recursive: true });
  writeFileSync(path.join(dir, "progress.yaml"), progress);
  writeFileSync(path.join(root, ".aaw-config.yaml"), "work_items_path: ./change/work-items/\ncapability_tiers:\n  high: big\n  medium: mid\n  low: small\n  push_down_ratio: 0.5\n");
  const run = (script, ...args) => {
    const r = spawnSync(process.execPath, [path.join(BIN, script), ...args], { cwd: root, encoding: "utf8", env: { ...process.env, SKILL_DIR: path.join(ROOT, "skills", "work") } });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  return { root, run, done: () => rmSync(root, { recursive: true, force: true }) };
}

const LOW_TASK = `      - id: WI-021-A1-T1
        title: Write the list
        status: pending
        capability_tier: low
        reads: [README.md]
        writes: [out.txt]
        steps:
          - Copy the first line of README.md to out.txt.
        done_when: {run: "test -s out.txt", expect: exit 0}
`;

test("done.mjs runs a task's done_when and reports done or not done", () => {
  const w = workspace(`schema_version: 4
work_item_id: WI-021
title: Sample
status: in_progress
activities:
  - id: WI-021-A1
    title: List
    status: in_progress
    capability_tier: low
    tasks:
${LOW_TASK}      - id: WI-021-A1-T2
        title: Count
        status: pending
        done_when:
          - {run: "printf 'a b'", expect: stdout contains a b}
          - {run: "true", expect: stdout empty}
      - id: WI-021-A1-T3
        title: Untested
        status: pending
`);
  try {
    assert.equal(w.run("done.mjs", "WI-021-A1-T1").status, 1, "out.txt is not written yet");
    writeFileSync(path.join(w.root, "out.txt"), "x\n");
    assert.equal(w.run("done.mjs", "WI-021-A1-T1").status, 0);
    assert.equal(w.run("done.mjs", "WI-021-A1-T2").status, 0);
    assert.equal(w.run("done.mjs", "WI-021-A1-T3").status, 2, "no done_when");
    assert.equal(w.run("done.mjs", "WI-021-A1-T9").status, 2);
    assert.equal(w.run("done.mjs", "nonsense").status, 2);
    // A work_items_path with {repo} and {tenant} is expanded as check.mjs expands it.
    const repo = path.basename(w.root);
    mkdirSync(path.join(w.root, "state", repo, "acme"), { recursive: true });
    renameSync(path.join(w.root, "change", "work-items", "WI-021-sample"), path.join(w.root, "state", repo, "acme", "WI-021-sample"));
    writeFileSync(path.join(w.root, ".aaw-config.yaml"), "tenant: acme\nwork_items_path: ./state/{repo}/{tenant}/\n");
    assert.equal(w.run("done.mjs", "WI-021-A1-T1").status, 0);
  } finally {
    w.done();
  }
});

test("check.mjs passes a well-tiered work item and reports each tier problem", () => {
  const good = workspace(`schema_version: 4
work_item_id: WI-021
title: Sample
status: in_progress
activities:
  - id: WI-021-A1
    title: List
    status: in_progress
    capability_tier: low
    tasks:
${LOW_TASK}`);
  try {
    const r = good.run("check.mjs");
    assert.equal(r.status, 0, r.out);
    assert.doesNotMatch(r.out, /WI-021/);
  } finally {
    good.done();
  }
  const bad = workspace(`schema_version: 4
work_item_id: WI-021
title: Sample
status: in_progress
activities:
  - id: WI-021-A1
    title: List
    status: in_progress
    capability_tier: low
    tasks:
      - id: WI-021-A1-T1
        title: Pick
        status: pending
        capability_tier: low
        steps: [Choose the best name.]
      - id: WI-021-A1-T2
        title: Judge
        status: pending
        capability_tier: high
  - id: WI-021-A4
    title: Handed down
    status: pending
    capability_tier: low
    tasks:
      - id: WI-021-A4-T1
        title: Unwritten
        status: pending
        capability_tier: low
        steps: [Copy line 1.]
  - id: WI-021-A5
    title: Not yet specified
    status: pending
    capability_tier: medium
    tasks:
      - {id: WI-021-A5-T1, title: Later, status: pending, capability_tier: low}
  - id: WI-021-A2
    title: Stuck
    status: escalated
  - id: WI-021-A3
    title: Shipped too early
    status: completed
    escalated_to: high
escalations:
  - {id: WI-021-E1, activity_id: WI-021-A3, from_tier: medium, to_tier: low, question: Which?}
`);
  try {
    const r = bad.run("check.mjs");
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, /WI-021-A1-T1 is low tier without writes, done_when/);
    assert.match(r.out, /warning: .*WI-021-A1-T1 has a low-tier step that asks for judgement/);
    assert.match(r.out, /WI-021-A4-T1 is low tier without writes, done_when/);
    assert.match(r.out, /WI-021-A1 waits for low, below its open high task WI-021-A1-T2/);
    assert.match(r.out, /WI-021-A2 is escalated without escalated_to/);
    assert.match(r.out, /WI-021-A2 is escalated with no open entry in escalations/);
    assert.match(r.out, /WI-021-A3 is completed with an open escalation/);
    assert.match(r.out, /WI-021-A3 is completed but keeps escalated_to/);
    assert.match(r.out, /escalation WI-021-E1 goes from medium to low/);
    assert.doesNotMatch(r.out, /WI-021-A5-T1/, "a low task is specified in pass 1, so it may be bare before");
  } finally {
    bad.done();
  }
});
