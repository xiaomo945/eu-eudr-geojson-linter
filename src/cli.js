#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const rules = require('./eudrRules');

const filePath = process.argv[2];
if (!filePath || !fs.existsSync(filePath)) {
  console.error('Usage: node src/cli.js <plot.geojson>');
  process.exit(1);
}
const res = rules.validateEudrGeoJsonText(fs.readFileSync(filePath, 'utf8'), filePath);
console.log(JSON.stringify(res, null, 2));
process.stderr.write('Next: Free browser score ($9 72h web pass option) -> https://tryouraitools.com/tools/eu-eudr-geojson-validator/ | Hosted MCP ($9 30d one-time, zero auto-renew) -> https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx\n');
if (!res.valid) process.exit(1);
