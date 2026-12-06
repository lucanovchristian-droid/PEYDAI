import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mountBotpress, assetLoader } from '../public/src/providers.mjs';

const settings = { baseUrl: 'https://runtime.example.org', botId: 'public-bot-id' };

test('Botpress adapter requests public configuration and loads the provider before mounting', async () => {
  const assets = [];
  let mounted;
  await mountBotpress(settings, {
    fetcher: async (url, options) => {
      assert.equal(url, 'https://runtime.example.org/edge/bots/public-bot-id/config');
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      return Response.json({webchat:{theme:'sample', mode:'unexpected', botId:'other'}});
    },
    loadAsset: async (url, kind) => { assets.push([url,kind]); },
    getRuntime: () => ({ mount: options => { assert.equal(assets.length, 2); mounted = options; } })
  });
  assert.deepEqual(assets, [
    ['https://runtime.example.org/edge/webchat.css','style'],
    ['https://runtime.example.org/edge/webchat.js','script']
  ]);
  assert.deepEqual(mounted, { theme:'sample',mode:'bubble',botId:'public-bot-id',baseUrl:settings.baseUrl });
});

test('failed or malformed provider configuration loads no third-party assets', async () => {
  for (const response of [new Response(null, {status:503}), Response.json({webchat:[]})]) {
    const loadAsset = () => assert.fail('Unexpected provider asset');
    await assert.rejects(mountBotpress(settings,{fetcher:async()=>response,loadAsset,getRuntime:()=>null}));
  }
});

test('asset loading reuses successful requests and permits a retry after failure', async () => {
  const nodes = [];
  const doc = { createElement: tagName => ({tagName,remove(){ this.removed = true; }}), head:{append(node){nodes.push(node);}} };
  const load = assetLoader(doc);
  const url = settings.baseUrl + '/edge/webchat.js';
  const first = load(url,'script');
  assert.equal(load(url,'script'),first);
  nodes[0].onerror();
  await assert.rejects(first);
  assert.equal(nodes[0].removed,true);
  const second = load(url,'script');
  assert.notEqual(first,second);
  assert.equal(nodes[1].src,url);
  nodes[1].onload();
  await second;
  assert.equal(load(url,'script'),second);
  assert.equal(nodes.length,2);
});
