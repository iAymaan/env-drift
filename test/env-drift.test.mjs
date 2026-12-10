import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { sourceNames, compare } from '../dist/analyzer.mjs';

test('detects static member access and destructuring without matching text or comments', () => {
  const code = `
    // process.env.FAKE
    const text = 'import.meta.env.FAKE';
    const { API_URL: url, ['REGION']: region, ...rest } = process.env;
    const token = process.env?.['TOKEN'];
    const mode = import.meta.env.MODE;
    const value = process.env[dynamic];
    const Component = () => <span>{mode}</span>;
  `;
  assert.deepEqual([...sourceNames(code)].sort(), ['API_URL', 'MODE', 'REGION', 'TOKEN']);
});

test('reports only key names and excludes assignment-like lines in multiline values', () => {
  const template = '\uFEFFexport API_URL="sample\nFAKE=sample"\r\nUNUSED=secret-value\r\n';
  assert.deepEqual(compare(new Set(['API_URL', 'TOKEN']), template), { missing: ['TOKEN'], unused: ['UNUSED'] });
});

test('CLI returns a clean JSON report for the TypeScript example', () => {
  const result = spawnSync(process.execPath, ['bin/env-drift.mjs', 'examples', '--strict', '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { missing: [], unused: [] });
});

test('CLI returns distinct codes for drift and missing templates', () => {
  const command = ['bin/env-drift.mjs', 'examples', '--template'];
  const empty = spawnSync(process.execPath, [...command, '../LICENSE'], { encoding: 'utf8' });
  assert.equal(empty.status, 1);
  assert.match(empty.stdout, /API_URL, APP_ENV/);
  const missing = spawnSync(process.execPath, [...command, 'missing.env'], { encoding: 'utf8' });
  assert.equal(missing.status, 2);
});
