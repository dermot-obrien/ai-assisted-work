// SPDX-FileCopyrightText: 2026 Dermot O'Brien
// SPDX-License-Identifier: Apache-2.0

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "tag-skill-releases.mjs");

const git = (root, args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

const run = (root, args = []) =>
  spawnSync(process.execPath, [SCRIPT, "--root", root, ...args], { encoding: "utf8" });

const fixture = ({ skillVersion = "1.2.3", bundleVersion = "1.2.3", changelog = true } = {}) => {
  const root = mkdtempSync(path.join(tmpdir(), "tag-skill-"));
  mkdirSync(path.join(root, "skills", "work"), { recursive: true });
  mkdirSync(path.join(root, ".claude-plugin"), { recursive: true });
  writeFileSync(
    path.join(root, "bundle.json"),
    JSON.stringify({
      skills: [{ name: "work", path: "skills/work", version: bundleVersion }],
    }),
  );
  writeFileSync(
    path.join(root, "skills", "work", "SKILL.md"),
    `---\nname: work\nmetadata:\n  version: "${skillVersion}"\n---\n`,
  );
  writeFileSync(
    path.join(root, ".claude-plugin", "marketplace.json"),
    JSON.stringify({ plugins: [{ name: "work", version: bundleVersion }] }),
  );
  writeFileSync(path.join(root, "plugin.json"), JSON.stringify({ version: bundleVersion }));
  writeFileSync(
    path.join(root, "CHANGELOG.md"),
    changelog ? `# Changelog\n\n## [work ${bundleVersion}] - 2026-12-21\n` : "# Changelog\n",
  );
  git(root, ["init", "-q"]);
  git(root, ["config", "user.name", "Test"]);
  git(root, ["config", "user.email", "test@example.com"]);
  git(root, ["add", "."]);
  git(root, ["commit", "-q", "-m", "fixture"]);
  return root;
};

test("a dry run names the missing tag and writes nothing", () => {
  const root = fixture();
  const result = run(root);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /work--v1\.2\.3: would tag/);
  assert.equal(git(root, ["tag", "-l"]), "");
});

test("--create writes the annotated tag once", () => {
  const root = fixture();
  const created = run(root, ["--create"]);
  assert.equal(created.status, 0, created.stderr);
  assert.equal(git(root, ["tag", "-l"]), "work--v1.2.3");
  assert.equal(git(root, ["cat-file", "-t", "work--v1.2.3"]), "tag");
  const again = run(root, ["--create"]);
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /already tagged/);
});

test("a version disagreement fails and writes no tag", () => {
  const root = fixture({ skillVersion: "1.2.4" });
  const result = run(root, ["--create"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /SKILL.md 1\.2\.4/);
  assert.equal(git(root, ["tag", "-l"]), "");
});

test("a missing changelog heading fails", () => {
  const root = fixture({ changelog: false });
  const result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /CHANGELOG.md has no heading/);
});
