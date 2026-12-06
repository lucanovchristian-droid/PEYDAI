import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../scripts/audit-release.mjs', import.meta.url));

test('release audit rejects local overrides and credential-like values without printing them', async t => {
  const root = await mkdtemp(join(tmpdir(), 'peydai-audit-test-'));
  t.after(() => rm(root, {recursive:true,force:true}));
  await writeFile(join(root,'README.md'),'# Clean fixture\n');
  const audit = () => spawnSync(process.execPath,[cli,root],{encoding:'utf8'});
  assert.equal(audit().status,0);
  const marker = ['s','k','-'].join('') + 'Z'.repeat(30);
  await writeFile(join(root,'config.local.json'),'{}');
  await writeFile(join(root,'leaked.json'),JSON.stringify({value:marker}));
  const result = audit();
  assert.equal(result.status,1);
  assert.match(result.stderr,/config\.local\.json: local or private artifact/);
  assert.match(result.stderr,/leaked\.json: common provider credential/);
  assert.ok(!result.stderr.includes(marker));
});
