#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Dermot O'Brien
// SPDX-License-Identifier: Apache-2.0

/**
 * Test the skill's YAML templates, and their annotated copies in docs/templates, against
 * schemas/work.schema.json, and the schema against a few cases it must refuse.
 *
 * A template carries placeholders where an identifier goes (WI-NNN); they are filled
 * with a sample number first, since an identifier pattern rightly refuses NNN.
 *
 * Needs the `yaml` package, the repository's one dev dependency in package.json, so it
 * runs after `npm ci`.
 *
 * Usage: node scripts/test-work-schema.mjs
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { Registry, validate } from "./validate-bundle.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const registry = new Registry();
const WORK = registry.addFile(path.join(ROOT, "schemas/work.schema.json"));
const def = (name) => registry.resolve(`${WORK}#/$defs/${name}`, null);

const fill = (text) => text.replace(/\b(WI|IN|OBJ|KR|MS|SP)-NNN\b/g, "$1-001");
const load = (rel) => parse(fill(readFileSync(path.join(ROOT, rel), "utf8")));

let failed = 0;
function expect(label, value, name, ok) {
  const d = def(name);
  const errors = validate(value, d.schema, registry, d.root);
  const pass = ok ? errors.length === 0 : errors.length > 0;
  console.log(`${pass ? "  ok  " : " FAIL "} ${label}`);
  if (!pass) {
    failed++;
    for (const e of ok ? errors : []) console.log(`        ${e.path}: ${e.message}`);
    if (!ok) console.log("        was accepted, and should have been refused");
  }
}

const templates = [
  ["skills/work/assets/templates/progress.yaml", "WorkItem"],
  ["skills/work/assets/templates/initiative-progress.yaml", "Initiative"],
  ["skills/work/assets/templates/objective-progress.yaml", "Objective"],
  ["skills/work/assets/templates/cadence.yaml", "Cadence"],
  ["docs/templates/progress.yaml", "WorkItem"],
  ["docs/templates/initiative-progress.yaml", "Initiative"],
  ["docs/templates/objective-progress.yaml", "Objective"],
  ["docs/templates/cadence.yaml", "Cadence"],
];
for (const [file, name] of templates) expect(`${file} matches $defs/${name}`, load(file), name, true);

const item = load(templates[0][0]);
const clone = () => JSON.parse(JSON.stringify(item));

let x = clone();
delete x.activities[0].produces;
expect("a schema version 3 activity without produces is refused", x, "WorkItem", false);

x = clone();
x.schema_version = 2;
delete x.activities[0].produces;
delete x.work_item_level;
expect("a schema version 2 activity without produces is accepted", x, "WorkItem", true);

x = clone();
x.type = "research:spike";
expect("a layer's namespaced work type is accepted", x, "WorkItem", true);

x = clone();
x.type = "x-research";
expect("a workspace's x- work type is accepted", x, "WorkItem", true);

x = clone();
x.type = "research";
expect("an unknown bare work type is refused", x, "WorkItem", false);

x = clone();
x.budget_points = 13;
x.activities[0].site_route = "/stories/ST-001/";
expect("a higher layer's fields are accepted (the types are open)", x, "WorkItem", true);

x = clone();
x.deliverables[0].state = "done";
expect("a deliverable state outside the product states is refused", x, "WorkItem", false);

x = clone();
x.schema_version = 4;
x.ongoing = true;
x.status = "idle";
x.artifacts.discovery = "./discovery.md";
x.artifacts.inputs = "./inputs/";
x.artifacts.history = "./history.yaml";
expect("a schema version 4 ongoing epic in idle state is accepted", x, "WorkItem", true);

x = clone();
x.schema_version = 3;
delete x.ongoing;
expect("a schema version 3 work item remains accepted", x, "WorkItem", true);

x = clone();
x.deliverables[0].id = "D058";
x.activities[0].produces = "D058";
expect("a backlog-scoped deliverable id (D058) is accepted", x, "WorkItem", true);

x = clone();
x.deliverables[0].id = "D-058";
x.activities[0].produces = "D-058";
expect("a hyphenated backlog-scoped deliverable id (D-058) is accepted", x, "WorkItem", true);

x = clone();
delete x.platform;
delete x.context_ids;
delete x.changes_published_language;
delete x.evidence_control_ids;
delete x.activities[0].capability;
delete x.activities[0].architecture_building_block;
delete x.activities[0].solution_building_block;
delete x.activities[0].enforcement_control_ids;
delete x.activities[0].control_ids;
expect("a work item that omits the optional reporting fields is accepted", x, "WorkItem", true);

// Deprecated architecture fields (DD-20): still accepted until 2.0.0.
x = clone();
x.platform = "PL-001";
x.context_ids = ["orders", "BC-001"];
x.changes_published_language = true;
x.evidence_control_ids = ["C-12"];
x.activities[0].capability = "CAP-045";
x.activities[0].architecture_building_block = "ABB-009";
x.activities[0].solution_building_block = "SBB-004";
x.activities[0].enforcement_control_ids = ["C-3"];
x.activities[0].control_ids = ["C-3", "C-10"];
expect("optional platform, context, control and building-block ids are accepted", x, "WorkItem", true);

x = clone();
x.platform = "the identity platform";
expect("a platform that is not PL-NNN is refused", x, "WorkItem", false);

x = clone();
x.context_ids = ["orders service"];
expect("a bounded context id that is not a short id is refused", x, "WorkItem", false);

x = clone();
x.evidence_control_ids = ["CTRL-1"];
expect("a control id that is not C-NNN is refused", x, "WorkItem", false);

x = clone();
x.activities[0].capability = "identity";
expect("a capability that is not CAP-NNN is refused", x, "WorkItem", false);

const cadence = load("skills/work/assets/templates/cadence.yaml");
const cadenceClone = () => JSON.parse(JSON.stringify(cadence));
let c = cadenceClone();
delete c.measure_ids;
delete c.evidence_due;
delete c.capacity_held_back;
expect("a cadence that omits the optional fields is accepted", c, "Cadence", true);

c = cadenceClone();
c.measure_ids = ["M-001"];
c.evidence_due = ["C-4"];
c.capacity_held_back = "two people for onboarding";
expect("a cadence may cite measures, list evidence due and record capacity held back", c, "Cadence", true);

c = cadenceClone();
c.measure_ids = [""];
expect("an empty outcome measure id is refused", c, "Cadence", false);

console.log(failed ? `\n${failed} failure(s).` : "\nwork.schema.json: all cases pass.");
process.exit(failed ? 1 : 0);
