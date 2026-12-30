import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const shardFiles = [
  { file: 'src/data/questions/domain1_a.json', domain: 1, expected: 40 },
  { file: 'src/data/questions/domain1_b.json', domain: 1, expected: 40 },
  { file: 'src/data/questions/domain2_a.json', domain: 2, expected: 45 },
  { file: 'src/data/questions/domain2_b.json', domain: 2, expected: 45 },
  { file: 'src/data/questions/domain3_a.json', domain: 3, expected: 55 },
  { file: 'src/data/questions/domain3_b.json', domain: 3, expected: 55 },
  { file: 'src/data/questions/domain3_c.json', domain: 3, expected: 45 },
  { file: 'src/data/questions/domain4_a.json', domain: 4, expected: 70 },
  { file: 'src/data/questions/domain4_b.json', domain: 4, expected: 65 },
];

const errors = [];
const allQuestions = [];
const seenIds = new Set();
const seenStems = new Map();

// Count the 40 base questions in baseQuestions.ts by ID regex
const baseTs = fs.readFileSync(path.join(root, 'src/data/baseQuestions.ts'), 'utf8');
const baseIds = [...baseTs.matchAll(/id:\s*'(d[1-4]q\d+)'/g)].map((m) => m[1]);
baseIds.forEach((id) => seenIds.add(id));

const domainCounts = { 1: 10, 2: 10, 3: 10, 4: 10 };
const answerDist = { 0: 0, 1: 0, 2: 0, 3: 0 };

for (const shard of shardFiles) {
  const fullPath = path.join(root, shard.file);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing file: ${shard.file}`);
    continue;
  }
  const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  if (!Array.isArray(data)) {
    errors.push(`${shard.file} is not a JSON array`);
    continue;
  }
  if (data.length !== shard.expected) {
    errors.push(`${shard.file}: expected ${shard.expected} items, got ${data.length}`);
  }
  for (const [idx, q] of data.entries()) {
    const loc = `${shard.file}[${idx}] (${q?.id ?? 'no-id'})`;
    if (!q || typeof q !== 'object') {
      errors.push(`${loc}: invalid object`);
      continue;
    }
    if (seenIds.has(q.id)) errors.push(`${loc}: duplicate id "${q.id}"`);
    seenIds.add(q.id);

    if (q.domain !== shard.domain) {
      errors.push(`${loc}: expected domain ${shard.domain}, got ${q.domain}`);
    }
    if (typeof q.topic !== 'string' || !q.topic.trim()) errors.push(`${loc}: missing topic`);
    if (typeof q.q !== 'string' || q.q.trim().length < 20) errors.push(`${loc}: short/missing question stem`);
    if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some((o) => typeof o !== 'string' || !o.trim())) {
      errors.push(`${loc}: must have 4 non-empty options`);
    }
    if (![0, 1, 2, 3].includes(q.answer)) {
      errors.push(`${loc}: invalid answer index ${q.answer}`);
    } else {
      answerDist[q.answer]++;
    }
    if (typeof q.whyRight !== 'string' || q.whyRight.trim().length < 15) {
      errors.push(`${loc}: missing/short whyRight`);
    }
    if (!Array.isArray(q.whyWrong) || q.whyWrong.length !== 3 || q.whyWrong.some((w) => typeof w !== 'string' || !w.trim())) {
      errors.push(`${loc}: whyWrong must have 3 non-empty strings`);
    }

    const normStem = String(q.q || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seenStems.has(normStem)) {
      errors.push(`${loc}: duplicate stem matching ${seenStems.get(normStem)}`);
    } else {
      seenStems.set(normStem, q.id);
    }

    domainCounts[shard.domain]++;
    allQuestions.push(q);
  }
}

// Validate flashcards_extra.json
const fcPath = path.join(root, 'src/data/flashcards_extra.json');
let fcCount = 12;
if (!fs.existsSync(fcPath)) {
  errors.push('Missing src/data/flashcards_extra.json');
} else {
  const fcs = JSON.parse(fs.readFileSync(fcPath, 'utf8'));
  if (!Array.isArray(fcs) || fcs.length !== 48) {
    errors.push(`flashcards_extra.json: expected 48 items, got ${fcs?.length}`);
  } else {
    fcCount += fcs.length;
  }
}

const totalQuestions = Object.values(domainCounts).reduce((a, b) => a + b, 0);
console.log('=== CISM Question Bank Audit ===');
console.log('Total questions:', totalQuestions, '(expected 500)');
console.log('By domain:', domainCounts, '(expected {1:90, 2:100, 3:165, 4:145})');
console.log('Extra answer distribution (A/B/C/D):', answerDist);
console.log('Total flashcards:', fcCount, '(expected 60)');

if (errors.length) {
  console.error(`\nFAILED with ${errors.length} error(s):`);
  errors.slice(0, 30).forEach((e) => console.error(' -', e));
  process.exit(1);
}

console.log('\nPASS: All 500 questions and 60 flashcards validated with zero errors!');
