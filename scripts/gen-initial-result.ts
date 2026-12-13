// Pre-computes the default (Priya) result at build time so the homepage paints the real
// figure instantly, with no placeholder and no layout shift. Runs automatically before `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateRecommendation } from '../server/engine/calculator.ts';
import { PRESET_PROFILES } from '../src/data/presets.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const result = calculateRecommendation(PRESET_PROFILES.priya);
fs.writeFileSync(path.join(root, 'src/data/initialResult.json'), JSON.stringify(result));
console.log(`initialResult.json: Priya keeps ₹${result.netAnnualGain} a year`);
