#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Dermot O'Brien
// SPDX-License-Identifier: Apache-2.0

/**
 * Post-install check for the work skill (DD-11).
 *
 * Run from the workspace root, with SKILL_DIR set to the installed skill's directory.
 * Checks that the locations .aaw-config.yaml names resolve, or their defaults when it is absent:
 * work_items_path, initiatives_path where set, and deliverables_register where set; and that
 * coordination, issues and integration_merge hold known values, with work items inside the
 * repository when coordination is github. With capability tiers, it also checks each open work item:
 * a low-tier task has steps, writes and done_when, an activity is not tiered below its open tasks,
 * and escalations are recorded and resolved (docs/concepts/capability-tiers.md).
 *
 * Exit 0: correct (warnings may be printed). Exit 1: problems, one line each.
 * Exit 2: usage or environment error. Offline and read-only.
 *
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseYaml } from "./yaml-lite.mjs";

const major = Number(process.versions.node.split(".")[0]);
if (major < 18) {
  console.error(`Node.js ${process.versions.node} is too old: this check needs 18 or newer.`);
  process.exit(2);
}
if (process.argv.length > 2 && !["-h", "--help"].includes(process.argv[2])) {
  console.error("usage: check.mjs   (run from the workspace root; takes no arguments)");
  process.exit(2);
}
if (process.argv[2]) {
  console.log("Checks .aaw-config.yaml and the paths it names. Run from the workspace root.");
  process.exit(0);
}

const skillDir = process.env.SKILL_DIR || path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const skill = path.basename(skillDir);
// The work skill creates the work item or initiative folder when it is missing (its start and
// initiative flows); the names before the merge are kept so an older install still checks.
const creates = new Set(["work", "aaw-start-work", "aaw-start-initiative"]);

const root = process.cwd();
const problems = [];
const warnings = [];

/** The top-level scalar keys of a YAML file, which is all .aaw-config.yaml needs here. */
function topLevel(text) {
  const out = {};
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const m = /^([A-Za-z_][\w-]*):\s*(.*?)\s*$/.exec(line);
    if (!m || m[2] === "") continue;
    let v = m[2];
    if (v[0] === '"' || v[0] === "'") {
      const end = v.indexOf(v[0], 1);
      v = end > 0 ? v.slice(1, end) : v.slice(1);
    } else v = v.replace(/\s+#.*$/, "");
    out[m[1]] = v === "null" || v === "~" ? null : v;
  }
  return out;
}

const TIERS = ["low", "medium", "high"];
const OPEN = (s) => !["completed", "skipped", "abandoned"].includes(s);
// Words that ask the reader to judge. A low-tier step names what to do, not what to weigh.
const JUDGEMENT = /\b(describe|summari[sz]e|decide|choose|assess|design|improve|appropriate|as needed|where relevant|if necessary)\b/i;

/** Capability-tier findings for one work item's progress.yaml (DD-19). Untiered items have none. */
function tierFindings(name, text) {
  if (!/\b(capability_tier|escalated_to|escalations):/.test(text) && !/status:\s*escalated\b/.test(text)) return;
  let doc;
  try {
    doc = parseYaml(text);
  } catch (e) {
    warnings.push(`${name}: progress.yaml could not be read in full (${e.message}), so its capability tiers were not checked.`);
    return;
  }
  const rank = (t) => TIERS.indexOf(t);
  const escalations = Array.isArray(doc?.escalations) ? doc.escalations : [];
  const openFor = (id) => escalations.some((e) => e && !e.resolved_at && (e.task_id === id || (e.activity_id === id && !e.task_id)));
  const tierOk = (where, t) => {
    if (t === undefined || t === null || TIERS.includes(t)) return true;
    problems.push(`${name}: ${where} capability_tier ${t} is not high, medium or low.`);
    return false;
  };
  const escalated = (where, x) => {
    if (x.status !== "escalated") {
      if (x.escalated_to) problems.push(`${name}: ${where} is ${x.status} but keeps escalated_to.`);
      return;
    }
    if (!x.escalated_to) problems.push(`${name}: ${where} is escalated without escalated_to. Name the tier it went up to.`);
    if (!openFor(x.id) && !(x.tasks || []).some((t) => t && openFor(t.id))) {
      problems.push(`${name}: ${where} is escalated with no open entry in escalations. Record the question there.`);
    }
  };
  for (const a of Array.isArray(doc?.activities) ? doc.activities : []) {
    if (!a || typeof a !== "object") continue;
    tierOk(a.id, a.capability_tier);
    escalated(a.id, a);
    if (!OPEN(a.status) && escalations.some((e) => e && !e.resolved_at && e.activity_id === a.id)) {
      problems.push(`${name}: ${a.id} is ${a.status} with an open escalation. Resolve the escalation first.`);
    }
    for (const t of Array.isArray(a.tasks) ? a.tasks : []) {
      if (!t || typeof t !== "object" || !tierOk(t.id, t.capability_tier)) continue;
      escalated(t.id, t);
      if (!OPEN(t.status)) continue;
      if (t.capability_tier && a.capability_tier && rank(a.capability_tier) < rank(t.capability_tier) && t.status !== "escalated") {
        problems.push(`${name}: ${a.id} waits for ${a.capability_tier}, below its open ${t.capability_tier} task ${t.id}. Raise the activity's tier or respecify the task.`);
      }
      // A low task needs its spec once its activity waits for low, which is after the specify pass.
      if ((t.capability_tier || a.capability_tier) !== "low" || a.capability_tier !== "low") continue;
      const missing = ["steps", "writes", "done_when"].filter((k) => !(Array.isArray(t[k]) ? t[k].length : t[k]));
      if (missing.length) problems.push(`${name}: ${t.id} is low tier without ${missing.join(", ")}. A low-tier task needs all three.`);
      const vague = (Array.isArray(t.steps) ? t.steps : []).filter((s) => typeof s === "string" && JUDGEMENT.test(s));
      if (vague.length) warnings.push(`${name}: ${t.id} has a low-tier step that asks for judgement ("${vague[0].slice(0, 60)}"). Name the action, or raise the tier.`);
    }
  }
  if (doc.status === "review" && escalations.some((e) => e && !e.resolved_at)) {
    problems.push(`${name}: in review with an open escalation. Resolve it first.`);
  }
  for (const e of escalations) {
    if (!e || typeof e !== "object") continue;
    if (TIERS.includes(e.from_tier) && TIERS.includes(e.to_tier) && rank(e.to_tier) <= rank(e.from_tier)) {
      problems.push(`${name}: escalation ${e.id} goes from ${e.from_tier} to ${e.to_tier}, which is not up.`);
    }
  }
}

const configFile = path.join(root, ".aaw-config.yaml");
// The file is optional: without it every key takes its default.
if (!existsSync(configFile)) {
  warnings.push(`.aaw-config.yaml: not found in ${root}, so the defaults apply. Create it to set work_items_path and the other keys.`);
}
{
  const cfg = existsSync(configFile) ? topLevel(readFileSync(configFile, "utf8")) : {};
  const tenant = cfg.tenant || "local";
  const expand = (p) =>
    path.resolve(
      root,
      p.replace(/^~(?=\/|\\|$)/, homedir()).replace(/\{tenant\}/g, tenant).replace(/\{repo\}/g, path.basename(root)),
    );

  const checkDir = (key, fallback, required) => {
    const raw = cfg[key] || fallback;
    const p = expand(raw);
    const shown = cfg[key] ? `${key} ${raw}` : `${key} (unset, so the default ${fallback})`;
    if (existsSync(p) && !statSync(p).isDirectory()) {
      problems.push(`.aaw-config.yaml: ${shown} resolves to ${p}, which is a file, not a folder. Point it at a folder.`);
    } else if (!existsSync(p)) {
      const line = `.aaw-config.yaml: ${shown} resolves to ${p}, which does not exist.`;
      if (creates.has(skill)) warnings.push(`${line} ${skill} creates it on first use.`);
      else if (!required) warnings.push(`${line} There is nothing to read until it exists.`);
      else problems.push(`${line} Create the folder, or correct ${key}.`);
    }
  };

  // A path the workspace states and that is missing is a misconfiguration. The default
  // missing is a workspace with no work in it yet, which is only worth a warning.
  checkDir("work_items_path", "./change/work-items/", Boolean(cfg.work_items_path));
  // Initiatives are optional, so a missing folder is only worth a warning.
  if (cfg.initiatives_path || skill === "aaw-start-initiative" || skill === "work") {
    checkDir("initiatives_path", "./change/initiatives/", false);
  }
  if (cfg.deliverables_register) {
    const p = expand(cfg.deliverables_register);
    if (!existsSync(p)) {
      problems.push(
        `.aaw-config.yaml: deliverables_register ${cfg.deliverables_register} resolves to ${p}, which does not exist. Correct it, or remove the key to name products without a register.`,
      );
    }
  }
  const oneOf = (key, allowed) => {
    if (cfg[key] && !allowed.includes(cfg[key])) {
      problems.push(`.aaw-config.yaml: ${key} ${cfg[key]} is not ${allowed.join(" or ")}.`);
    }
  };
  oneOf("coordination", ["files", "github"]);
  oneOf("issues", ["none", "github"]);
  oneOf("integration_merge", ["human", "agent"]);
  if (cfg.coordination === "github") {
    // Workers in separate checkouts share the plan only through the repository.
    const items = expand(cfg.work_items_path || "./change/work-items/");
    const rel = path.relative(root, items);
    if (rel.startsWith("..") || path.isAbsolute(rel)) {
      problems.push(`.aaw-config.yaml: coordination github needs work_items_path inside the repository, so the plan travels with the branches; ${items} is outside ${root}.`);
    }
    if (!existsSync(path.join(root, ".git"))) {
      warnings.push(`.aaw-config.yaml: coordination github, but ${root} is not the root of a git checkout. Claims are branches on its remote.`);
    }
  }
  if (existsSync(configFile) && /^capability_tiers:/m.test(readFileSync(configFile, "utf8"))) {
    let tiers;
    try {
      tiers = parseYaml(readFileSync(configFile, "utf8")).capability_tiers;
    } catch (e) {
      warnings.push(`.aaw-config.yaml: could not be read in full (${e.message}), so capability_tiers was not checked.`);
    }
    if (tiers && typeof tiers === "object") {
      for (const k of Object.keys(tiers)) {
        if (![...TIERS, "push_down_ratio"].includes(k)) problems.push(`.aaw-config.yaml: capability_tiers.${k} is not high, medium, low or push_down_ratio.`);
      }
      const r = tiers.push_down_ratio;
      if (r !== undefined && r !== null && !(typeof r === "number" && r > 0 && r <= 1)) {
        problems.push(`.aaw-config.yaml: capability_tiers.push_down_ratio ${r} is not a number above 0 and at most 1.`);
      }
    } else if (tiers !== undefined && tiers !== null) problems.push(".aaw-config.yaml: capability_tiers is a mapping of tier to model, with push_down_ratio.");
  }
  if (cfg.mode && !["local-fs", "cloud"].includes(cfg.mode)) {
    problems.push(`.aaw-config.yaml: mode ${cfg.mode} is not local-fs or cloud.`);
  }

  // Evergreen hygiene (read-only warnings only; never fails exit code):
  // surface active work items behind schema_version 4, with legacy files, or with many completed activities.
  const CURRENT_SCHEMA = 4;
  const COMPACT_THRESHOLD = 15;
  const itemsDir = expand(cfg.work_items_path || "./change/work-items/");
  if (existsSync(itemsDir) && statSync(itemsDir).isDirectory()) {
    for (const entry of readdirSync(itemsDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || !/^WI-\d+/i.test(entry.name)) continue;
      const wiDir = path.join(itemsDir, entry.name);
      const progPath = path.join(wiDir, "progress.yaml");
      if (!existsSync(progPath)) continue;
      const text = readFileSync(progPath, "utf8");
      const meta = topLevel(text);
      if (meta.status === "done" || meta.status === "abandoned") continue;
      const sv = Number(meta.schema_version || 1);
      const legacyFiles = ["scope-ai.md", "research.md"].filter((f) => existsSync(path.join(wiDir, f)));
      if (sv < CURRENT_SCHEMA || legacyFiles.length) {
        const why = [
          sv < CURRENT_SCHEMA ? `schema_version ${sv} (< ${CURRENT_SCHEMA})` : null,
          legacyFiles.length ? `legacy ${legacyFiles.join(", ")}` : null,
        ].filter(Boolean).join("; ");
        warnings.push(`${entry.name}: ${why}; /work progress will offer an upgrade via references/migrate.md.`);
      }
      tierFindings(entry.name, text);
      const completedActivities = (text.match(/^\s{2,4}status:\s*completed\b/gm) || []).length;
      if (completedActivities > COMPACT_THRESHOLD) {
        warnings.push(`${entry.name}: ${completedActivities} completed activities in progress.yaml; consider compacting older entries to history.yaml.`);
      }
    }
  }
}

for (const w of warnings) console.log(`warning: ${w}`);
for (const p of problems) console.log(p);
if (problems.length === 0) console.log(`${skill}: ok`);
process.exit(problems.length ? 1 : 0);
