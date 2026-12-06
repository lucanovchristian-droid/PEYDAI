import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chooseLocale, loadConfig, parseConfig } from '../public/src/config.mjs';

const example = JSON.parse(await readFile(new URL('../public/config.example.json', import.meta.url)));
const base = new URL('https://example.org/peydai/');
const parse = value => parseConfig(value, base);

test('the public defaults load locally and keep all three language editions', () => {
  const config = parse(example);
  assert.equal(config.assistant.type, 'preview');
  assert.equal(config.brand.name, 'PanEuropa Youth Diplomatic AI (PEYDAI)');
  assert.equal(config.brand.tagline, 'Artificial Intelligence for the Next Generation of European Leaders.');
  assert.equal(config.brand.logo, 'https://example.org/peydai/assets/mark.svg');
  assert.deepEqual(Object.keys(config.locales), ['bg','en','fr']);
  assert.equal(chooseLocale(config, 'FR'), 'fr');
  assert.equal(chooseLocale(config, 'invalid%'), 'bg');
  assert.equal(chooseLocale(config, null), 'bg');
});

test('organisations can choose a logo, colours, a translated locale and their own hosted assistant', () => {
  const config = parse({
    ...example,
    brand: { ...example.brand, logo: './assets/custom.png', accent: '#123456', name: 'Civic Lab', tagline: 'An example slogan' },
    defaultLocale: 'es',
    locales: { es: { label: 'ES', messages: { open: 'Abrir asistente' } } },
    assistant: { type: 'link', url: 'https://assistant.example.org/welcome' }
  });
  assert.equal(config.brand.name, 'Civic Lab');
  assert.equal(config.brand.tagline, 'An example slogan');
  assert.equal(config.brand.logo, 'https://example.org/peydai/assets/custom.png');
  assert.equal(config.brand.accent, '#123456');
  assert.equal(config.locales.es.messages.open, 'Abrir asistente');
  assert.equal(config.locales.es.messages.close, 'Close');
  assert.equal(config.assistant.url, 'https://assistant.example.org/welcome');
});

test('URLs, unexpected keys, unsafe colors and misplaced credentials are rejected', () => {
  const authenticated = new URL('https://example.org/');
  authenticated.username = 'user';
  authenticated.password = 'example';
  for (const url of ['javascript:alert(1)', 'http://example.org/', authenticated.href]) {
    assert.throws(() => parse({ ...example, assistant: { type: 'link', url } }));
  }
  for (const logo of ['https://other.invalid/logo.svg','./assets/../logo.svg','./assets/logo.js','./assets/logo.svg?v=2']) {
    assert.throws(() => parse({ ...example, brand: { ...example.brand, logo } }));
  }
  assert.throws(() => parse({ ...example, brand: { ...example.brand, primary: 'var(--fake)' } }));
  assert.throws(() => parse({ ...example, locales: { en: { label: 'EN' } } }));
  assert.throws(() => parse({ ...example, assistant: { type: 'preview', unexpectedField: 'example' } }));
  assert.throws(() => parse({ ...example, assistant: { type: 'botpress-edge', baseUrl: 'https://example.org/path', botId: 'other' } }));
});

test('a standard 404 loads the public defaults and an invalid override falls back with a status', async () => {
  for (const [response, fallback] of [[new Response(null, {status:404}), false], [Response.json({broken:true}), true]]) {
    const requests = [];
    const read = async url => {
      requests.push(url.pathname);
      return url.pathname.endsWith('config.local.json') ? response : Response.json(example);
    };
    const loaded = await loadConfig(base, read);
    assert.deepEqual(requests, ['/peydai/config.local.json', '/peydai/config.example.json']);
    assert.equal(loaded.fallback, fallback);
    assert.equal(loaded.config.assistant.type, 'preview');
  }
});

test('a valid override loads without requesting the fallback', async () => {
  const read = async url => {
    assert.match(url.pathname, /config\.local\.json$/);
    return Response.json({ ...example, assistant: {type:'link',url:'https://chat.example.org/'} });
  };
  assert.equal((await loadConfig(base, read)).config.assistant.type, 'link');
});
