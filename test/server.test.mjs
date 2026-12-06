import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../scripts/serve.mjs';

test('local preview serves the app and public assets, and keeps project files private', async t => {
  const server = await makeServer();
  t.after(() => new Promise(resolve => server.close(resolve)));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(base);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<title>PanEuropa Youth Diplomatic AI \(PEYDAI\)<\/title>/);
  assert.match(html, /Artificial Intelligence for the Next Generation of European Leaders\./);
  assert.match(html, /src="\.\/src\/app\.mjs"/);
  const module = await fetch(base + '/src/app.mjs', {method:'HEAD'});
  assert.equal(module.status, 200);
  assert.match(module.headers.get('content-type'), /javascript/);
  const legacy = await fetch(base + '/ai/?lang=fr',{redirect:'manual'});
  assert.equal(legacy.status,308);
  assert.equal(legacy.headers.get('location'),'/?lang=fr');
  for (const path of ['/LICENSE','/.git/config','/scripts/serve.mjs','/%2e%2e%2fLICENSE','/%5cREADME.md']) {
    assert.equal((await fetch(base+path)).status,404);
  }
  assert.equal((await fetch(base,{method:'POST'})).status,405);
});
