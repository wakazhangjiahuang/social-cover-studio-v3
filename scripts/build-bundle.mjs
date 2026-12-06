#!/usr/bin/env node
// Compiles all 5 V3.0 Cover KB libraries into workbench/data-bundle.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const readText = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const readJsonl = (rel) => fs.readFileSync(path.join(root, rel), 'utf8').split(/\r?\n/).filter(l => l.trim()).map(l => JSON.parse(l));

const tracks = {};
for (const name of fs.readdirSync(path.join(root, 'tracks')).sort()) {
  const full = path.join(root, 'tracks', name);
  if (!fs.statSync(full).isDirectory()) continue;
  tracks[name] = {
    id: name,
    fact_sheet: readText(`tracks/${name}/01_fact_sheet.md`),
    accounts: readJson(`tracks/${name}/02_accounts.json`),
    external_data: readJson(`tracks/${name}/03_external_data.json`),
  };
}

const bundle = {
  version: '3.0.0',
  builtAt: new Date().toISOString(),
  platforms8: readJson('kernel/blocks/platform_surfaces_8.json'),
  layouts17: readJson('kernel/blocks/layout_families_17.json'),
  coverMenu: readJson('kernel/blocks/cover_formulas_menu.json'),
  jev24: readJson('kernel/judges/24_cover_jev_questions.json'),
  visualJev5: readJson('kernel/judges/5_visual_jev_questions.json'),
  hardGate: readJson('kernel/judges/cover_hard_gate_rules.json'),
  safeZones: readJson('kernel/judges/safe_zones.json'),
  rules2026: readJson('platform-sop/cover_rules_2026.json'),
  styles18: readJson('styles/presets_18.json'),
  prompts: {
    writer: readText('kernel/prompts/01_phase1_title_writer.md'),
    blindJudge: readText('kernel/prompts/02_phase1_blind_judge.md'),
    dnaExtractor: readText('kernel/prompts/03_phase2_style_dna_extractor.md'),
    visualJudge: readText('kernel/prompts/04_phase2_visual_judge.md'),
  },
  tracks,
  corpus: {
    golden: readJsonl('corpus/cover_golden.jsonl'),
    negative: readJsonl('corpus/cover_negative.jsonl'),
    editPairs: readJsonl('corpus/cover_edit_pairs.jsonl'),
  }
};

const outPath = path.join(root, 'workbench/data-bundle.js');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `window.COVER_KB = ${JSON.stringify(bundle)};\n`, 'utf8');
console.log(`Built ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
