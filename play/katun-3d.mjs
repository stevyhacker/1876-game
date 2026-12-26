// Run inside the separate 3D web build, before its own publish.mjs validation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).name, 'katun-1876-3d');
execFileSync(process.execPath, ['build.mjs', '--web'], { stdio: 'inherit' });
