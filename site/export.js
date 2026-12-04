// Export a pilot dataset plus one critic run as a single JSON file for the
// website wiki (tomdehnel.com/rare-tokens/). Hand labels and critic verdicts
// sit side by side; nothing is merged or adjudicated here.
// Usage: node site/export.js <out.json> [runs/<dir>] [data/file.json]

const fs = require('fs');
const path = require('path');

const out = process.argv[2];
if (!out) throw new Error('usage: node site/export.js <out.json> [runDir] [dataFile]');
const root = path.join(__dirname, '..');
const runDir = path.resolve(process.argv[3] || path.join(root, 'runs', '2026-10-30-v1'));
const dataFile = path.resolve(process.argv[4] || path.join(root, 'data', 'weinstein-2018.json'));

const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const critic = Object.fromEntries(
  fs.readdirSync(runDir).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(runDir, f), 'utf8')))
    .map((it) => [it.id, it])
);

// Display names for items whose source coined no term.
const NAMES = {
  'religion-not-virus': 'religion is not a virus',
  'physics-stagnation': 'stagnation in physics',
  'even-temperament': 'even temperament',
  'satoh-sponge-bat': 'Satoh sponge bat',
};

const score = (it) => it.novelty * it.content * it.survival;
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

const items = data.items.map((h) => {
  const c = critic[h.id];
  return {
    id: h.id,
    term: h.term ?? NAMES[h.id] ?? h.id,
    coined: h.term != null,
    claim: h.claim,
    quote: h.quote,
    search_volume: h.search_volume ?? null,
    hand: { ...pick(h, ['kind', 'refuted_if', 'synonyms', 'prior_art', 'verdict', 'novelty', 'content', 'survival', 'notes']), score: score(h) },
    critic: c
      ? { ...pick(c, ['kind', 'strong_form', 'weak_form', 'refuted_if', 'synonyms', 'prior_art', 'strongest_criticism', 'verdict', 'novelty', 'content', 'survival', 'confidence']), score: score(c) }
      : null,
  };
});

const result = {
  generated_by: 'rare-token-miner/site/export.js',
  source: data.source,
  scales: data.scales,
  search_volume_note: data.search_volume_note,
  run: path.basename(runDir),
  adjudication: 'pending',
  items,
};

fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
console.log(`wrote ${items.length} items (${items.filter((i) => i.critic).length} with critic records) to ${out}`);
