#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Dermot O'Brien
// SPDX-License-Identifier: Apache-2.0

/**
 * Runs a task's done_when check (docs/concepts/capability-tiers.md): the mechanical test that a
 * low-tier task is finished. No judgement: the command's exit code or output decides.
 *
 *   done.mjs <WI-NNN-AN-TN> [--file <progress.yaml>] [--json]
 *
 * Run from the workspace root. Without --file, the work item's folder is found under
 * work_items_path in .aaw-config.yaml (default ./change/work-items/). The command runs in a shell
 * from the workspace root.
 *
 * Exit 0: done. Exit 1: not done (the output says why). Exit 2: usage, or the task has no
 * done_when. Needs Node.js 18+.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { parseYaml } from "./yaml-lite.mjs";

const USAGE = "usage: done.mjs <WI-NNN-AN-TN> [--file <progress.yaml>] [--json]";
const args = process.argv.slice(2);
const json = args.includes("--json");
const fileAt = args.indexOf("--file");
const file = fileAt >= 0 ? args[fileAt + 1] : null;
const id = args.find((a, k) => !a.startsWith("--") && (fileAt < 0 || k !== fileAt + 1));
if (["-h", "--help"].includes(args[0])) {
  console.log(USAGE);
  process.exit(0);
}
const m = /^(WI-\d{3,})-A\d+-T\d+$/.exec(id || "");
if (!m || (fileAt >= 0 && !file)) {
  console.error(USAGE);
  process.exit(2);
}

function out(result, text, code) {
  if (json) console.log(JSON.stringify(result, null, 2));
  else console.log(text);
  process.exit(code);
}

function findProgress(wi) {
  const cfgPath = path.join(process.cwd(), ".aaw-config.yaml");
  let cfg = {};
  if (existsSync(cfgPath)) {
    try {
      cfg = parseYaml(readFileSync(cfgPath, "utf8")) || {};
    } catch {
      // A config this reader cannot parse keeps the defaults; check.mjs reports the config.
    }
  }
  // The same expansion check.mjs applies: ~, {tenant} and {repo}.
  const dir = String(cfg.work_items_path || "./change/work-items/")
    .replace(/^~(?=\/|\\|$)/, homedir())
    .replace(/\{tenant\}/g, cfg.tenant || "local")
    .replace(/\{repo\}/g, path.basename(process.cwd()));
  const items = path.resolve(process.cwd(), dir);
  if (!existsSync(items)) return null;
  const folder = readdirSync(items, { withFileTypes: true }).find((e) => e.isDirectory() && (e.name === wi || e.name.startsWith(`${wi}-`)));
  const p = folder && path.join(items, folder.name, "progress.yaml");
  return p && existsSync(p) ? p : null;
}

const progress = file || findProgress(m[1]);
if (!progress || !existsSync(progress)) {
  console.error(`no progress.yaml found for ${m[1]}; pass --file`);
  process.exit(2);
}
const doc = parseYaml(readFileSync(progress, "utf8"));
const task = (doc?.activities || []).flatMap((a) => a?.tasks || []).find((t) => t && t.id === id);
if (!task) {
  console.error(`${id} is not in ${progress}`);
  process.exit(2);
}
const checks = Array.isArray(task.done_when) ? task.done_when : task.done_when ? [task.done_when] : [];
const EXPECT = /^(exit (\d+)|stdout empty|stdout (equals|contains) (.+))$/;
if (!checks.length || checks.some((c) => !c || typeof c.run !== "string" || typeof c.expect !== "string" || !EXPECT.test(c.expect.trim()))) {
  console.error(
    `${id} has no done_when with run and an expect of exit <n>, stdout empty, stdout equals <text> or stdout contains <text>, so it cannot be checked mechanically. Escalate it.`,
  );
  process.exit(2);
}
const results = [];
const lines = [];
for (const c of checks) {
  const e = EXPECT.exec(c.expect.trim());
  const r = spawnSync(c.run, { shell: true, encoding: "utf8", cwd: process.cwd(), maxBuffer: 64 * 1024 * 1024 });
  const stdout = (r.stdout || "").replace(/\s+$/, "");
  let ok;
  if (e[2] !== undefined) ok = r.status === Number(e[2]);
  else if (e[1] === "stdout empty") ok = r.status === 0 && stdout === "";
  else if (e[3] === "equals") ok = r.status === 0 && stdout === e[4].trim();
  else ok = r.status === 0 && stdout.includes(e[4].trim());
  results.push({ run: c.run, expect: c.expect, exit: r.status, stdout: stdout.slice(0, 2000), done: ok });
  const shown = stdout.length > 400 ? `${stdout.slice(0, 400)}...` : stdout;
  lines.push(
    ok
      ? `  ok: ${c.run} (${c.expect})`
      : `  failed: ${c.run}\n    expected ${c.expect}; it exited ${r.status}${shown ? ` and printed:\n${shown}` : " and printed nothing"}${r.stderr ? `\n    stderr: ${r.stderr.trim().slice(0, 400)}` : ""}`,
  );
}
const done = results.every((r) => r.done);
out({ task: id, done, checks: results }, `${id}: ${done ? "done" : "not done"}\n${lines.join("\n")}`, done ? 0 : 1);
