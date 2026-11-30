import { readFile } from 'node:fs/promises';
import { analyzeTelemetry, readTelemetry } from '../src/telemetry/analysis.ts';

const files = process.argv.slice(2);
if (files.length === 0) throw new Error('Usage: node --experimental-strip-types scripts/alpha-004-analyze.mjs <session.json> [...]');
const results = [];
for (const file of files) {
  const data = readTelemetry(JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, '')));
  results.push({ file, ...analyzeTelemetry(data) });
}
console.log(JSON.stringify(results, null, 2));
