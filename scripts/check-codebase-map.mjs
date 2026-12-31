#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const MAP_PATH = join(ROOT, 'CODEBASE_MAP.md');
const mapContent = readFileSync(MAP_PATH, 'utf8');

function listDirs(relDir) {
  const full = join(ROOT, relDir);
  return readdirSync(full)
    .filter((entry) => statSync(join(full, entry)).isDirectory())
    .sort();
}

function listCodeFiles(relDir, extPattern) {
  const full = join(ROOT, relDir);
  return readdirSync(full)
    .filter((entry) => statSync(join(full, entry)).isFile() && extPattern.test(entry))
    .sort();
}

const missing = [];

for (const dir of listDirs('src/Php')) {
  if (!mapContent.includes(`${dir}/`) && !mapContent.includes(`**${dir}**`)) {
    missing.push(`src/Php/${dir}/`);
  }
}

for (const file of listCodeFiles('src/Php/Mcp/Tools', /\.php$/)) {
  const stem = file.replace(/\.php$/, '');
  if (!mapContent.includes(file) && !mapContent.includes(stem)) {
    missing.push(`src/Php/Mcp/Tools/${file}`);
  }
}

for (const relDir of ['src/Editor/shell', 'src/Admin', 'src/GlobalStyles']) {
  for (const file of listCodeFiles(relDir, /\.(ts|tsx)$/)) {
    if (!mapContent.includes(file)) {
      missing.push(`${relDir}/${file}`);
    }
  }
}

if (missing.length > 0) {
  console.error('CODEBASE_MAP.md is out of sync. Missing entries:');
  for (const item of missing) {
    console.error(`  - ${item}`);
  }
  process.exit(1);
}

console.log('CODEBASE_MAP.md check passed: all tracked folders and modules are listed.');
