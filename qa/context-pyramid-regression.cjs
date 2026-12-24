#!/usr/bin/env node
'use strict';
// Structural check of the context pyramid (docs/context): no duplicated registers, no broken relative links.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', 'docs', 'context');
const REGISTERS = ['STATUS.md', 'BACKLOG.md', 'CHANGELOG.md', 'DECISIONS.md', 'ROADMAP.md', 'README.md', 'PROTOCOL.md', 'VISION.md'];
const errors = [];

for (const name of REGISTERS) {
  const file = path.join(ROOT, name);
  if (!fs.existsSync(file)) { errors.push(name + ': missing'); continue; }
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const title = lines.find(l => /^# /.test(l));
  const copies = lines.filter(l => l === title).length;
  // A repeated level-1 title means the register was concatenated twice by a bad merge (see #327).
  if (copies > 1) errors.push(name + ': title "' + title + '" appears ' + copies + ' times (duplicated register)');
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.md')) {
      const text = fs.readFileSync(full, 'utf8');
      for (const m of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
        const target = m[1];
        if (/^[a-z]+:/i.test(target)) continue;
        let decoded = target;
        try { decoded = decodeURI(target); } catch { /* keep raw */ }
        if (!fs.existsSync(path.resolve(path.dirname(full), decoded))) {
          errors.push(path.relative(ROOT, full) + ': broken link -> ' + target);
        }
      }
    }
  }
}
walk(ROOT);

if (errors.length) {
  console.error('Context pyramid regression: FAIL');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log('Context pyramid regression: PASS');
