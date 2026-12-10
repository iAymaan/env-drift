#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { compare, sourceNames } from '../dist/analyzer.mjs';

const skipped = new Set(['node_modules', 'vendor', 'dist', 'build', 'coverage', 'out']);
const usage = 'Usage: env-drift [directory] [--template .env.example] [--strict] [--json]';

async function scan(directory, used, state) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || skipped.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await scan(path, used, state);
    if (!entry.isFile() || !/\.(?:[cm]?[jt]s|[jt]sx)$/i.test(entry.name) || /\.d\.[cm]?ts$/i.test(entry.name)) continue;
    const source = await readFile(path, 'utf8');
    try {
      for (const name of sourceNames(source, path)) used.add(name);
      state.files++;
    } catch {
      state.invalid++;
    }
  }
}

async function main() {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      options: { template: { type: 'string' }, strict: { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean' } },
    });
  } catch {
    console.error(usage);
    return 2;
  }
  if (args.values.help) { console.log(usage); return 0; }
  if (args.positionals.length > 1) { console.error(usage); return 2; }
  const root = resolve(args.positionals[0] ?? '.');
  let template;
  try {
    template = await readFile(resolve(root, args.values.template ?? '.env.example'), 'utf8');
  } catch {
    console.error('Could not read the environment template. Check --template or add .env.example.');
    return 2;
  }
  const used = new Set();
  const state = { files: 0, invalid: 0 };
  try {
    await scan(root, used, state);
  } catch {
    console.error('Could not finish reading the source directory.');
    return 2;
  }
  if (state.invalid || !state.files) {
    console.error(state.invalid ? `Could not parse ${state.invalid} source file(s).` : 'No supported source files found.');
    return 2;
  }
  const result = compare(used, template);
  if (args.values.json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`Missing from template (${result.missing.length}): ${result.missing.join(', ') || 'none'}`);
    console.log(`Declared without a static reference (${result.unused.length}): ${result.unused.join(', ') || 'none'}`);
  }
  return Number(Boolean(result.missing.length || (args.values.strict && result.unused.length)));
}

process.exitCode = await main();
