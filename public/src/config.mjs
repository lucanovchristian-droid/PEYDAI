import { strings } from './strings.mjs';

function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`Invalid ${label}`);
  return value;
}

function text(value, label, max = 120) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new TypeError(`Invalid ${label}`);
  return value.trim();
}

function fields(value, keys, label) {
  const shape = object(value, label);
  if (Object.keys(shape).some(key => !keys.includes(key))) throw new TypeError(`Unknown ${label} option`);
  return shape;
}

function httpsUrl(value, label) {
  const url = new URL(text(value, label, 1500));
  if (url.protocol !== 'https:' || url.username || url.password) throw new TypeError(`Invalid ${label} URL`);
  return url;
}

function logoUrl(value, base) {
  const url = new URL(text(value, 'logo', 240), base);
  const assetDir = new URL('./assets/', base);
  if (url.origin !== assetDir.origin || url.username || url.password || url.search || url.hash
      || !url.pathname.startsWith(assetDir.pathname) || url.pathname.includes('%')
      || !/\.(?:svg|png|webp|jpe?g)$/i.test(url.pathname)) {
    throw new TypeError('Logo must be an image in the local assets directory');
  }
  return url.href;
}

function color(value, label) {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw new TypeError(`Invalid ${label} color`);
  return value;
}

function canonical(locale) {
  try {
    return new Intl.Locale(locale).baseName;
  } catch {
    return null;
  }
}

function parseLocales(value) {
  const entries = Object.entries(object(value, 'locales'));
  if (!entries.length || entries.length > 20) throw new TypeError('Configure between 1 and 20 locales');
  const locales = Object.create(null);
  for (const [locale, raw] of entries) {
    if (canonical(locale) !== locale || locale.length > 35) throw new TypeError('Use canonical locale codes');
    const { label, messages = {} } = fields(raw, ['label', 'messages'], 'locale');
    const overrides = {};
    for (const [key, val] of Object.entries(fields(messages, Object.keys(strings.en), 'message'))) {
      if (key === 'topics') {
        if (!Array.isArray(val) || !val.length || val.length > 8) throw new TypeError('Invalid topics');
        overrides.topics = val.map(topic => {
          if (!Array.isArray(topic) || topic.length !== 2) throw new TypeError('Invalid topic');
          return [text(topic[0], 'topic title'), text(topic[1], 'example prompt', 900)];
        });
      } else {
        overrides[key] = text(val, key, 600);
      }
    }
    const language = new Intl.Locale(locale).language;
    locales[locale] = { label: text(label, 'language label', 30), messages: {...(strings[language] ?? strings.en), ...overrides} };
  }
  return locales;
}

function parseAssistant(input) {
  const { type } = object(input, 'assistant');
  if (type === 'preview') {
    fields(input, ['type'], 'preview');
    return { type };
  }
  if (type === 'link') {
    const { url } = fields(input, ['type', 'url'], 'hosted assistant');
    return { type, url: httpsUrl(url, 'assistant').href };
  }
  if (type === 'botpress-edge') {
    const { baseUrl, botId: rawBotId } = fields(input, ['type', 'baseUrl', 'botId'], 'Botpress');
    const botId = text(rawBotId, 'bot ID');
    const origin = httpsUrl(baseUrl, 'Botpress origin');
    if (origin.href !== origin.origin + '/' || !/^[a-z0-9_-]{1,120}$/i.test(botId)) {
      throw new TypeError('Set an HTTPS origin and a public bot ID');
    }
    return { type, baseUrl: origin.origin, botId };
  }
  throw new TypeError('Unknown assistant type');
}

export function parseConfig(value, base) {
  const { brand, defaultLocale, locales: rawLocales, assistant } = fields(value, ['brand', 'defaultLocale', 'locales', 'assistant'], 'configuration');
  const { name, tagline, organization, organizationUrl, logo, primary, accent } = fields(brand, ['name','tagline','organization','organizationUrl','logo','primary','accent'], 'brand');
  const locales = parseLocales(rawLocales);
  if (typeof defaultLocale !== 'string' || !Object.hasOwn(locales, defaultLocale)) throw new TypeError('Invalid default locale');
  return {
    brand: {
      name: text(name, 'name', 90),
      tagline: tagline === undefined ? '' : text(tagline, 'tagline', 140),
      organization: text(organization, 'organization'),
      organizationUrl: httpsUrl(organizationUrl, 'organization').href,
      logo: logoUrl(logo, base),
      primary: color(primary, 'primary'),
      accent: color(accent, 'accent')
    },
    locales, defaultLocale, assistant: parseAssistant(assistant)
  };
}

export function chooseLocale(config, requested) {
  const locale = canonical(requested);
  return Object.hasOwn(config.locales, locale) ? locale : config.defaultLocale;
}

export async function loadConfig(base, fetcher = fetch) {
  const read = async path => {
    const response = await fetcher(new URL(path, base), { cache: 'no-store', credentials: 'omit', redirect: 'error' });
    if (response.status === 404 && path === './config.local.json') return null;
    if (!response.ok) throw new Error('Configuration request failed');
    return parseConfig(await response.json(), base);
  };
  try {
    const local = await read('./config.local.json');
    if (local) return { config: local, fallback: false };
  } catch {
    return { config: await read('./config.example.json'), fallback: true };
  }
  return { config: await read('./config.example.json'), fallback: false };
}
