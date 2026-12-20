#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Dermot O'Brien
// SPDX-License-Identifier: Apache-2.0

/**
 * Tag each skill release that is on the current commit and not yet tagged.
 *
 *   node scripts/tag-skill-releases.mjs           print what would be tagged
 *   node scripts/tag-skill-releases.mjs --create  create the missing annotated tags
 *   node scripts/tag-skill-releases.mjs --push    create them and push each new tag
 *
 * A skill is ready when bundle.json, SKILL.md, the marketplace entry and
 * plugin.json name the same version, and CHANGELOG.md has a heading for that
 * skill and version. An existing tag is left where it is. The Release workflow
 * runs --push on every push to main.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN_SKILL = "work";
const HERE = path.dirname(fileURLToPath(import.meta.url));

const die = (message, code = 1) => {
  process.stderr.write(`tag-skill-releases: ${message}\n`);
  process.exit(code);
};

const usage = () => {
  process.stdout.write(`Usage: node scripts/tag-skill-releases.mjs [--create | --push] [--root <dir>]

Print each skill whose current version has no tag. --create writes the missing
annotated tags on HEAD. --push writes them and pushes each new tag to origin.
An existing tag is left unchanged. Exit 1 when a version disagrees or a
changelog heading is missing.
`);
};

const git = (root, args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

const skillVersion = (text) => {
  const match = text.match(/^ {2}version:\s*"([^"]+)"/m);
  return match ? match[1] : null;
};

const changelogHas = (changelog, name, version) => {
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const heading = new RegExp(
    `^## (?:${name} \\[${escaped}\\]|\\[${name} ${escaped}\\])(?:\\s|,|$)`,
    "m",
  );
  return heading.test(changelog);
};

const parseArgs = (argv) => {
  const options = { create: false, push: false, root: path.join(HERE, "..") };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      usage();
      process.exit(0);
    }
    if (arg === "--create") options.create = true;
    else if (arg === "--push") {
      options.create = true;
      options.push = true;
    } else if (arg === "--root") {
      const root = argv[i + 1];
      if (!root) die("--root needs a directory", 2);
      options.root = path.resolve(root);
      i += 1;
    } else die(`unknown option ${arg}`, 2);
  }
  return options;
};

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

const plan = (root) => {
  const bundle = readJson(path.join(root, "bundle.json"));
  const marketplacePath = path.join(root, ".claude-plugin", "marketplace.json");
  const marketplace = existsSync(marketplacePath) ? readJson(marketplacePath) : null;
  const pluginPath = path.join(root, "plugin.json");
  const plugin = existsSync(pluginPath) ? readJson(pluginPath) : null;
  const changelog = readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const problems = [];
  const releases = [];

  if (plugin && plugin.version) {
    const tracked = bundle.skills.find((skill) => skill.name === PLUGIN_SKILL);
    if (!tracked) problems.push(`plugin.json is checked against ${PLUGIN_SKILL}, which bundle.json does not list`);
    else if (plugin.version !== tracked.version) {
      problems.push(`plugin.json ${plugin.version} is not ${PLUGIN_SKILL} ${tracked.version}`);
    }
  }

  for (const skill of bundle.skills) {
    const skillFile = path.join(root, skill.path, "SKILL.md");
    if (!existsSync(skillFile)) {
      problems.push(`${skill.name}: ${skill.path}/SKILL.md is missing`);
      continue;
    }
    const fromSkill = skillVersion(readFileSync(skillFile, "utf8"));
    if (fromSkill !== skill.version) {
      problems.push(`${skill.name}: bundle.json ${skill.version} is not SKILL.md ${fromSkill}`);
    }
    if (marketplace) {
      const entry = (marketplace.plugins ?? []).find((item) => item.name === skill.name);
      if (!entry) problems.push(`${skill.name}: marketplace.json has no entry`);
      else if (entry.version !== skill.version) {
        problems.push(`${skill.name}: marketplace.json ${entry.version} is not bundle.json ${skill.version}`);
      }
    }
    if (!changelogHas(changelog, skill.name, skill.version)) {
      problems.push(`${skill.name}: CHANGELOG.md has no heading for ${skill.version}`);
    }
    const tag = `${skill.name}--v${skill.version}`;
    let exists = false;
    try {
      git(root, ["rev-parse", "-q", "--verify", `refs/tags/${tag}`]);
      exists = true;
    } catch {
      exists = false;
    }
    releases.push({ name: skill.name, version: skill.version, tag, exists });
  }

  return { problems, releases };
};

const main = () => {
  const options = parseArgs(process.argv.slice(2));
  const { problems, releases } = plan(options.root);
  if (problems.length) {
    for (const problem of problems) process.stderr.write(`${problem}\n`);
    process.exit(1);
  }

  const missing = releases.filter((release) => !release.exists);
  for (const release of releases) {
    const state = release.exists ? "already tagged" : options.create ? "tagging" : "would tag";
    process.stdout.write(`${release.tag}: ${state}\n`);
  }

  if (!options.create || missing.length === 0) return;

  try {
    git(options.root, ["config", "user.name"]);
    git(options.root, ["config", "user.email"]);
  } catch {
    die("git user.name and user.email must be set before creating a tag");
  }

  for (const release of missing) {
    git(options.root, ["tag", "-a", release.tag, "-m", `${release.name} ${release.version}`]);
    if (options.push) git(options.root, ["push", "origin", `refs/tags/${release.tag}`]);
  }
};

main();
