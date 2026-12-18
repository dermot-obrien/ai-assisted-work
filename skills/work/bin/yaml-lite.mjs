// SPDX-FileCopyrightText: 2026 Dermot O'Brien
// SPDX-License-Identifier: Apache-2.0

/**
 * A small reader for the YAML that progress.yaml is written in, so the work skill's scripts
 * stay free of dependencies. It reads block mappings and sequences, plain and quoted scalars,
 * flow sequences and flow mappings of scalars, comments and literal or folded block scalars.
 * It does not read anchors, aliases, tags, multi-document files or multi-line flow
 * collections; a file that needs those is reported as unreadable rather than misread.
 *
 *   import { parseYaml } from "./yaml-lite.mjs";
 */

export class YamlLiteError extends Error {}

function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === "\\" && quote === '"') i++;
      else if (c === "'" && quote === "'" && line[i + 1] === "'") i++;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'") {
      if (i === 0 || /[\s:\[{,-]/.test(line[i - 1])) quote = c;
    } else if (c === "#" && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i).trimEnd();
  }
  return line.trimEnd();
}

function scalar(raw) {
  const s = raw.trim();
  if (s === "" || s === "~" || s === "null" || s === "Null" || s === "NULL") return null;
  if (s[0] === '"') {
    if (s[s.length - 1] !== '"' || s.length < 2) throw new YamlLiteError(`unclosed string: ${s}`);
    return JSON.parse(s.replace(/\\'/g, "'"));
  }
  if (s[0] === "'") {
    if (s[s.length - 1] !== "'" || s.length < 2) throw new YamlLiteError(`unclosed string: ${s}`);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (s[0] === "[" || s[0] === "{") return flow(s);
  if (/^(true|True|TRUE)$/.test(s)) return true;
  if (/^(false|False|FALSE)$/.test(s)) return false;
  if (/^[-+]?\d+$/.test(s)) return Number(s);
  if (/^[-+]?(\d+\.\d*|\.\d+|\d+)([eE][-+]?\d+)?$/.test(s)) return Number(s);
  if (/^[&*!]/.test(s)) throw new YamlLiteError(`anchors, aliases and tags are not read: ${s}`);
  return s;
}

function splitFlow(inner) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let cur = "";
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (quote) {
      cur += c;
      if (c === "\\" && quote === '"') cur += inner[++i] ?? "";
      else if (c === quote) quote = null;
      continue;
    }
    if ((c === '"' || c === "'") && /^\s*([^:]*:\s*)?$/.test(cur)) quote = c;
    else if (c === "[" || c === "{") depth++;
    else if (c === "]" || c === "}") depth--;
    if (c === "," && depth === 0) {
      parts.push(cur);
      cur = "";
    } else cur += c;
  }
  if (cur.trim() !== "") parts.push(cur);
  return parts.map((p) => p.trim());
}

function flow(s) {
  const close = s[0] === "[" ? "]" : "}";
  if (s[s.length - 1] !== close) throw new YamlLiteError(`flow collections must close on the same line: ${s}`);
  const parts = splitFlow(s.slice(1, -1));
  if (close === "]") return parts.map(scalar);
  const out = {};
  for (const p of parts) {
    const m = /^("[^"]*"|'[^']*'|[^:]+?)\s*:(?:\s+(.*))?$/.exec(p);
    if (!m) {
      out[scalar(p)] = null;
      continue;
    }
    out[scalar(m[1])] = scalar(m[2] ?? "");
  }
  return out;
}

const KEY = /^("[^"]*"|'[^']*'|[^\s"'#][^:#]*?)\s*:(?:\s+(.*)|$)/;

export function parseYaml(text) {
  const raw = text.replace(/\r\n/g, "\n").split("\n");
  const lines = [];
  for (let n = 0; n < raw.length; n++) {
    const r = raw[n];
    if (/^\t/.test(r)) throw new YamlLiteError(`line ${n + 1}: tabs are not allowed for indentation`);
    if (/^---\s*$/.test(r) && lines.length === 0) continue;
    if (/^(---|\.\.\.)\s*$/.test(r)) throw new YamlLiteError(`line ${n + 1}: only one document is read`);
    lines.push({ n: n + 1, raw: r });
  }
  let i = 0;

  const indentOf = (r) => r.length - r.trimStart().length;
  const blank = (r) => r.trim() === "" || r.trim().startsWith("#");
  function skip() {
    while (i < lines.length && blank(lines[i].raw)) i++;
  }

  function blockScalar(header, parentIndent) {
    const folded = header[0] === ">";
    const keep = header.includes("+");
    const strip = header.includes("-");
    const out = [];
    let ind = null;
    while (i < lines.length) {
      const r = lines[i].raw;
      if (r.trim() === "") {
        out.push("");
        i++;
        continue;
      }
      const d = indentOf(r);
      if (d <= parentIndent) break;
      if (ind === null) ind = d;
      if (d < ind) break;
      out.push(r.slice(ind));
      i++;
    }
    while (!keep && out.length && out[out.length - 1] === "") out.pop();
    let s = folded ? foldBlock(out) : out.join("\n");
    if (!strip && out.length) s += "\n";
    return s;
  }

  /** Folds a `>` block: a break between two plain lines becomes a space, blank lines stay. */
  function foldBlock(out) {
    let s = "";
    let prev = null;
    let blanks = 0;
    for (const l of out) {
      if (l === "") {
        blanks++;
        continue;
      }
      if (prev !== null) {
        const plain = !/^[ \t]/.test(prev) && !/^[ \t]/.test(l);
        s += plain ? (blanks ? "\n".repeat(blanks) : " ") : "\n".repeat(blanks + 1);
      } else s += "\n".repeat(blanks);
      s += l;
      prev = l;
      blanks = 0;
    }
    return s + "\n".repeat(blanks);
  }

  /** Index of the quote that closes the string opening at s[0], or -1. */
  function closing(s) {
    for (let k = 1; k < s.length; k++) {
      if (s[0] === '"' && s[k] === "\\") k++;
      else if (s[0] === "'" && s[k] === "'" && s[k + 1] === "'") k++;
      else if (s[k] === s[0]) return k;
    }
    return -1;
  }

  /** Joins a scalar's continuation lines the way YAML folds them. */
  function fold(parts) {
    let out = parts[0];
    let blanks = 0;
    for (const p of parts.slice(1)) {
      if (p === "") {
        blanks++;
        continue;
      }
      if (blanks) out += "\n".repeat(blanks);
      else if (/(^|[^\\])(\\\\)*\\$/.test(out) && parts[0][0] === '"') out = out.slice(0, -1);
      else out += " ";
      out += p;
      blanks = 0;
    }
    return out;
  }

  /** A scalar that starts on this line and may run on to more-indented lines. */
  function inline(first, ownIndent) {
    const q = first[0] === '"' || first[0] === "'";
    if (q && closing(first) >= 0) return scalar(stripComment(first));
    if (!q) {
      const v = stripComment(first);
      if (v[0] === "[" || v[0] === "{") return scalar(v);
    }
    const parts = [q ? first.trimEnd() : stripComment(first)];
    for (;;) {
      if (i >= lines.length) break;
      const r = lines[i].raw;
      if (r.trim() === "") {
        parts.push("");
        i++;
        continue;
      }
      if (indentOf(r) <= ownIndent) break;
      if (!q && r.trimStart().startsWith("#")) break;
      parts.push(q ? r.trim() : stripComment(r.trim()));
      i++;
      if (q && closing(fold(parts)) >= 0) break;
    }
    while (parts.length > 1 && parts[parts.length - 1] === "") parts.pop();
    const text = fold(parts);
    if (q) {
      const end = closing(text);
      if (end < 0) throw new YamlLiteError(`unclosed string: ${text.slice(0, 60)}`);
      return scalar(text.slice(0, end + 1));
    }
    return scalar(text);
  }

  function value(rest, ownIndent, line) {
    const v = rest == null ? "" : stripComment(rest);
    if (/^[|>][+-]?\d*$/.test(v)) return blockScalar(v, ownIndent);
    if (v !== "") return inline(rest.trim(), ownIndent);
    skip();
    if (i >= lines.length) return null;
    const d = indentOf(lines[i].raw);
    const t = lines[i].raw.trimStart();
    if (d > ownIndent) return node(d);
    if (d === ownIndent && (t === "-" || t.startsWith("- "))) return node(d);
    return null;
  }

  function mapping(ind, first) {
    const out = first || {};
    for (;;) {
      skip();
      if (i >= lines.length) return out;
      const { raw: r, n } = lines[i];
      const d = indentOf(r);
      if (d < ind) return out;
      if (d > ind) throw new YamlLiteError(`line ${n}: unexpected indentation`);
      const t = stripComment(r.trimStart());
      if (t === "-" || t.startsWith("- ")) return out;
      const m = KEY.exec(t);
      if (!m) throw new YamlLiteError(`line ${n}: cannot read "${t}"`);
      const key = String(scalar(m[1]));
      i++;
      out[key] = value(m[2], ind, n);
    }
  }

  function sequence(ind) {
    const out = [];
    for (;;) {
      skip();
      if (i >= lines.length) return out;
      const { raw: r, n } = lines[i];
      const d = indentOf(r);
      if (d < ind) return out;
      const t = stripComment(r.trimStart());
      if (d > ind) throw new YamlLiteError(`line ${n}: unexpected indentation`);
      if (!(t === "-" || t.startsWith("- "))) return out;
      const rest = t === "-" ? "" : t.slice(2).trim();
      const itemIndent = d + 2 + (t.slice(2).length - t.slice(2).trimStart().length);
      if (rest === "") {
        i++;
        out.push(value("", d, n));
        continue;
      }
      if (rest.startsWith("- ") || rest === "-") throw new YamlLiteError(`line ${n}: nested sequences on one line are not read`);
      const m = rest[0] === "[" || rest[0] === "{" || rest[0] === '"' || rest[0] === "'" ? null : KEY.exec(rest);
      if (m) {
        const first = {};
        i++;
        first[String(scalar(m[1]))] = value(m[2], itemIndent, n);
        out.push(mapping(itemIndent, first));
      } else {
        i++;
        out.push(inline(t.slice(2).trim(), d));
      }
    }
  }

  function node(ind) {
    skip();
    const t = lines[i].raw.trimStart();
    return t === "-" || t.startsWith("- ") ? sequence(ind) : mapping(ind);
  }

  skip();
  if (i >= lines.length) return null;
  const d = indentOf(lines[i].raw);
  const result = node(d);
  skip();
  if (i < lines.length) throw new YamlLiteError(`line ${lines[i].n}: unexpected indentation`);
  return result;
}
