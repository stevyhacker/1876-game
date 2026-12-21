// Run inside the separate 3D web build, before its own publish.mjs validation.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { webPage } from './web-assets.mjs';

const file = 'dist/index.html';
const page = readFileSync(file, 'utf8');
assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).name, 'katun-1876-3d');
assert.ok(page.includes('rel="canonical" href="https://katun.bogosavljevic.me/"'));
writeFileSync(file, webPage(page, 'katun-3d'));
