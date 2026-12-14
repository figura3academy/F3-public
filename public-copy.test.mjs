import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const allow = new Set([
  '.gitignore', 'README.md', 'index.html', 'package.json',
  'demo.css', 'demo.js', 'f3-streak.js', 'theme.css', 'theme.js',
  'calc-engine.js', 'calc17b-keys.js', 'calc17b.css',
  'f3-content-layout.css', 'f3-layout-tokens.css', 'f3-media-layout.css',
  'f3-portal-visual.css', 'f3-study-base.css', 'calculadora-web.html',
  'calculator-engine.test.mjs', 'public-copy.test.mjs', 'streak.test.mjs'
]);
function walk(base = '') {
  return readdirSync(join(root, base), {withFileTypes:true}).flatMap(d => {
    if (base === '' && d.name === '.git') return [];
    const path = base ? base + '/' + d.name : d.name;
    assert.ok(d.isFile() || d.isDirectory(), 'Solo archivos regulares: ' + path);
    return d.isDirectory() ? walk(path) : [path];
  });
}
const source = path => readFileSync(join(root, path), 'utf8');

test('la copia de distribución contiene solo la lista de archivos aceptados', () => {
  assert.deepEqual(walk().sort(), [...allow].sort());
});

test('el frontend solo carga recursos locales existentes', () => {
  for (const page of ['index.html', 'calculadora-web.html']) {
    const html = source(page), rel = new URL(page, import.meta.url);
    for (const [, asset] of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
      if (asset.startsWith('#')) continue;
      assert.doesNotMatch(asset, /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i);
      assert.ok(existsSync(new URL(asset, rel)), page + ': ' + asset);
    }
  }
  assert.match(source('index.html'), /connect-src 'none'/);
});
