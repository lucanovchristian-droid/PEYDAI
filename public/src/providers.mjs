const edgeOptions = { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' };

export async function mountBotpress(settings, { fetcher = fetch, loadAsset, getRuntime }) {
  const { baseUrl, botId } = settings;
  const response = await fetcher(`${baseUrl}/edge/bots/${encodeURIComponent(botId)}/config`, {
    ...edgeOptions, signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Assistant configuration unavailable');
  const { webchat } = await response.json();
  if (!webchat || typeof webchat !== 'object' || Array.isArray(webchat)) throw new Error('Invalid assistant configuration');
  await Promise.all([
    loadAsset(`${baseUrl}/edge/webchat.css`, 'style'),
    loadAsset(`${baseUrl}/edge/webchat.js`, 'script')
  ]);
  const runtime = getRuntime();
  if (typeof runtime?.mount !== 'function') throw new Error('Assistant runtime unavailable');
  await runtime.mount({ ...webchat, mode: 'bubble', baseUrl, botId });
}

export function assetLoader(document) {
  const pending = new Map();
  return function load(url, kind) {
    if (pending.has(url)) return pending.get(url);
    const task = new Promise((resolve, reject) => {
      const node = document.createElement(kind === 'style' ? 'link' : 'script');
      const timer = setTimeout(fail, 12000);
      function cleanup() {
        clearTimeout(timer);
        node.onload = node.onerror = null;
      }
      function fail() {
        cleanup();
        node.remove();
        reject(new Error('Assistant assets unavailable'));
      }
      node.onload = () => { cleanup(); resolve(); };
      node.onerror = fail;
      if (kind === 'style') {
        node.rel = 'stylesheet';
        node.href = url;
      } else {
        node.src = url;
        node.referrerPolicy = 'no-referrer';
      }
      document.head.append(node);
    }).catch(error => {
      pending.delete(url);
      throw error;
    });
    pending.set(url, task);
    return task;
  };
}
