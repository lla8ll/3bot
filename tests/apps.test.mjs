import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'src/data/apps.json'), 'utf8'));
test('five apps, unique slugs', () => {
  assert.equal(data.apps.length, 5);
  assert.equal(new Set(data.apps.map(a => a.slug)).size, 5);
});
test('all urls are https', () => {
  for (const a of data.apps) for (const k of ['siteUrl','repoUrl','releasesUrl']) assert.ok(a[k].startsWith('https://'), `${a.slug} ${k}`);
});
test('icons exist in public', () => {
  for (const a of data.apps) assert.ok(existsSync(join(root, 'public', a.icon)), a.icon);
});
test('each app has features, tags, version', () => {
  for (const a of data.apps) {
    assert.ok(a.features.length >= 5, a.slug);
    assert.ok(a.tags.length >= 3, a.slug);
    assert.match(a.updatedAt, /^\d{4}-\d{2}-\d{2}$/);
    if (a.slug !== "hafizati" || a.version !== null) assert.match(a.version, /^v\d+\.\d+\.\d+$/);
    if (a.android !== null) assert.match(a.android.version, /^v\d+\.\d+\.\d+$/);
  }
});
test('only 3bot-notes may contain note in its slug', () => {
  assert.ok(!data.apps.some(a => a.slug.includes('note') && a.slug !== '3bot-notes'));
});
