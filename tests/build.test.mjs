import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
execFileSync('node', ['scripts/build.mjs'], { cwd: root });
test('home page generated with all apps', () => {
  const html = readFileSync(join(root, 'dist/index.html'), 'utf8');
  for (const name of ['رفيقي','مدونة 3bot','Pocket Notes','حافظتي']) assert.ok(html.includes(name), name);
  assert.ok(html.includes('a.8@mail.com'));
});
test('app, about, privacy, 404 pages generated', () => {
  for (const p of ['apps/rafeqi/index.html','apps/3bot-blog/index.html','apps/pocket-notes/index.html','apps/hafizati/index.html','about/index.html','privacy/index.html','404.html','sitemap.xml','robots.txt','manifest.webmanifest','sw.js'])
    assert.ok(existsSync(join(root, 'dist', p)), p);
});
