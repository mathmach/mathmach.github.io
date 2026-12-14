import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { DOCS_INDEX, type DocItem } from '../../src/docsData.ts';
import type { Lang } from '../../src/i18n.ts';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDir, '../..');

test('docs index contains identical document IDs across all supported languages', () => {
  const languages: Lang[] = ['en', 'pt', 'es'];

  for (const lang of languages) {
    assert.ok(Array.isArray(DOCS_INDEX[lang]));
    assert.ok(DOCS_INDEX[lang].length > 0);
  }

  const enIds = DOCS_INDEX.en.map((item: DocItem) => item.id);
  const ptIds = DOCS_INDEX.pt.map((item: DocItem) => item.id);
  const esIds = DOCS_INDEX.es.map((item: DocItem) => item.id);

  assert.strictEqual(enIds.length, ptIds.length);
  assert.strictEqual(enIds.length, esIds.length);

  assert.deepStrictEqual(new Set(ptIds), new Set(enIds));
  assert.deepStrictEqual(new Set(esIds), new Set(enIds));
});

test('every document item conforms to structural metadata requirements', () => {
  const languages: Lang[] = ['en', 'pt', 'es'];
  const validCategories = new Set(['Architecture', 'Foundation']);

  for (const lang of languages) {
    for (const item of DOCS_INDEX[lang]) {
      assert.ok(typeof item.id === 'string' && item.id.length > 0);
      assert.ok(validCategories.has(item.category));
      assert.ok(typeof item.title === 'string' && item.title.trim().length > 0);
      assert.ok(typeof item.subtitle === 'string' && item.subtitle.trim().length > 0);
      assert.ok(typeof item.file === 'string' && item.file.endsWith('.md'));
      assert.match(item.readTime, /^\d+\s*min$/);
      assert.ok(Array.isArray(item.highlights));
      assert.ok(item.highlights.length >= 3);

      for (const highlight of item.highlights) {
        assert.ok(typeof highlight === 'string' && highlight.trim().length > 0);
      }
    }
  }
});

test('every registered document file exists in repository and public distribution', () => {
  const languages: Lang[] = ['en', 'pt', 'es'];

  for (const lang of languages) {
    for (const item of DOCS_INDEX[lang]) {
      const canonicalDocPath = path.resolve(projectRoot, 'docs', item.file);
      assert.ok(fs.existsSync(canonicalDocPath), `Canonical doc file missing: ${canonicalDocPath}`);
      assert.ok(fs.readFileSync(canonicalDocPath, 'utf8').trim().length > 0);

      const localizedPublicPath = path.resolve(projectRoot, 'public/docs', lang, item.file);
      const fallbackPublicPath = path.resolve(projectRoot, 'public/docs', item.file);

      assert.ok(
        fs.existsSync(localizedPublicPath),
        `Localized public mirror missing for ${item.id} (${lang}): ${localizedPublicPath}`
      );
      assert.ok(fs.readFileSync(localizedPublicPath, 'utf8').trim().length > 0);
      assert.ok(fs.existsSync(fallbackPublicPath), `Public mirror missing for ${item.id}: ${fallbackPublicPath}`);
      assert.ok(fs.readFileSync(fallbackPublicPath, 'utf8').trim().length > 0);
    }
  }
});

test('recent and upgraded docs exist across locales without raw mermaid fences', () => {
  const languages: Lang[] = ['en', 'pt', 'es'];
  const requiredIds = [
    'automated-testing',
    'agentic-engineering-adr',
    'academic-dsr',
    'security-network-data',
    'containers-cicd-infra',
    'scalability-architecture',
    'frontend-web-vitals',
  ];

  for (const lang of languages) {
    const byId = new Map(DOCS_INDEX[lang].map((item: DocItem) => [item.id, item]));
    for (const requiredId of requiredIds) {
      const entry = byId.get(requiredId);
      assert.ok(entry, `Missing required doc ${requiredId} for locale ${lang}`);
      const localizedPath = path.resolve(projectRoot, 'public/docs', lang, entry.file);
      const content = fs.readFileSync(localizedPath, 'utf8');
      assert.ok(!/```mermaid/i.test(content), `Unsupported mermaid fence found in ${localizedPath}`);
    }
  }
});

test('all documentation files avoid decorative heading emojis and AI-slop clichés', () => {
  const languages: Lang[] = ['en', 'pt', 'es'];
  const headingEmojiRegex = /^#{1,6}\s+.*[\p{Extended_Pictographic}\u2600-\u27BF]/u;
  const aiSlopRegex =
    /not merely|not just|is not a binary state|is not a spontaneous event|não é meramente|não é um estado binário|não é um evento espontâneo|no es meramente|no es un estado binario|no es un evento espontáneo|\b(delve|tapestry|astronomical|unyielding|seamlessly|game-changer|supercharge|synergy|battle-tested|cutting-edge|world-class|indispensável|imprescindible)\b/i;

  const filesToCheck = new Set<string>([
    path.resolve(projectRoot, 'docs/README.md'),
    path.resolve(projectRoot, 'public/docs/README.md'),
  ]);

  for (const lang of languages) {
    for (const item of DOCS_INDEX[lang]) {
      filesToCheck.add(path.resolve(projectRoot, 'docs', item.file));
      filesToCheck.add(path.resolve(projectRoot, 'public/docs', lang, item.file));
    }
  }

  for (const filePath of filesToCheck) {
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      assert.ok(!headingEmojiRegex.test(line), `Decorative heading emoji at ${filePath}:${idx + 1}`);
      assert.ok(!aiSlopRegex.test(line), `AI-slop phrasing at ${filePath}:${idx + 1}: ${line}`);
    }
  }
});
