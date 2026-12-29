import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rules = require('../src/eudrRules.js');
const ROOT = path.resolve(import.meta.dirname, '..');

test('passes valid CCW >=6-decimal WGS84 polygon', () => {
  const poly = {
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [10.123456, 50.123456],
        [10.223456, 50.123456],
        [10.223456, 50.223456],
        [10.123456, 50.223456],
        [10.123456, 50.123456]
      ]]
    }
  };
  const res = rules.validateEudrGeoJson(poly, 'valid.geojson');
  assert.equal(res.valid, true);
  assert.equal(res.polygonsChecked, 1);
  assert.equal(res.findings.length, 0);
});

test('catches bowtie self-intersection, <6 decimals, unclosed ring, and redlines', () => {
  const bad = {
    type: 'Polygon',
    coordinates: [[
      [10.12, 50.12],
      [10.22, 50.22],
      [10.22, 50.12],
      [10.12, 50.22],
      [10.13, 50.12]
    ]]
  };
  const ids = rules.validateEudrGeoJson(bad, 'bad.geojson').findings.map((f) => f.ruleId);
  assert.ok(ids.includes('EUDR_PRECISION_BELOW_6_DECIMALS'));
  assert.ok(ids.includes('EUDR_POLYGON_RING_NOT_CLOSED'));
  assert.ok(ids.includes('EUDR_POLYGON_SELF_INTERSECTION'));
  assert.equal(rules.toSarif([]).version, '2.1.0');

  const forbidden = /\b(Permanent|Lifetime|Forever|Perpetual|PayPal|useaitools\.me|workers\.dev|prod_4jslo|prod_6NCT|prod_3jJI|prod_7O6F|Zero-PII|RAM-only)\b|\u2014|49\/yr|19\/mo|3 free|5 free/i;
  for (const rel of ['package.json', 'README.md', 'CHANGELOG.md', 'src/extension.js', 'src/cli.js', 'src/eudrRules.js']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!forbidden.test(content), `Redline hit in ${rel}`);
  }
});
