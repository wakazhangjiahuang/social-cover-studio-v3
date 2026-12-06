#!/usr/bin/env node
// V3.0 Automated KB Integrity, Zero-Byte & Workbench JS Syntax Validator
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const errors = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', '__pycache__', 'node_modules'].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) { walk(full); continue; }
    const rel = path.relative(root, full);
    if (fs.statSync(full).size === 0 && ent.name !== '.nojekyll') {
      errors.push(`Zero-byte file: ${rel}`);
    }
    if (ent.name.endsWith('.json')) {
      try { JSON.parse(fs.readFileSync(full, 'utf8')); }
      catch (e) { errors.push(`Invalid JSON ${rel}: ${e.message}`); }
    }
    if (ent.name.endsWith('.jsonl')) {
      fs.readFileSync(full, 'utf8').split(/\r?\n/).filter(l => l.trim()).forEach((l, i) => {
        try { JSON.parse(l); } catch (e) { errors.push(`Invalid JSONL ${rel}:${i+1}: ${e.message}`); }
      });
    }
  }
}
walk(root);

const tracksDir = path.join(root, 'tracks');
for (const name of fs.readdirSync(tracksDir)) {
  const td = path.join(tracksDir, name);
  if (!fs.statSync(td).isDirectory()) continue;
  for (const req of ['01_fact_sheet.md', '02_accounts.json', '03_external_data.json']) {
    if (!fs.existsSync(path.join(td, req))) errors.push(`Missing tracks/${name}/${req}`);
  }
}

const htmlPath = path.join(root, 'workbench/index.html');
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  [...html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/gi)].forEach((m, idx) => {
    const code = m[1].trim();
    if (!code) return;
    try { new vm.Script(code, { filename: `workbench/index.html#script-${idx}` }); }
    catch (e) { errors.push(`JS SyntaxError in workbench/index.html#${idx}: ${e.message}`); }
  });
}

if (errors.length) {
  console.error('KB VALIDATION FAILED:\n' + errors.map(e => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log('KB VALIDATION PASSED (0 errors, 0 unexpected zero-byte files, workbench JS syntax OK).');
