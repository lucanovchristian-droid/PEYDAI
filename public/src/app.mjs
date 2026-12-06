import { chooseLocale, loadConfig } from './config.mjs';
import { assetLoader, mountBotpress } from './providers.mjs';
import { strings } from './strings.mjs';

const root = document.documentElement;
const byId = id => document.getElementById(id);
const setText = (id, value) => { byId(id).textContent = value; };
const base = new URL('../', import.meta.url);

function contrastingInk(hex) {
  const [red, green, blue] = [1, 3, 5].map(index => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  const luminance = .2126 * red + .7152 * green + .0722 * blue;
  return luminance > .179 ? '#000000' : '#ffffff';
}

function configureTheme(messages) {
  const button = byId('theme');
  const media = matchMedia('(prefers-color-scheme: dark)');
  const key = 'peydai-theme';
  const themeValue = value => ['light', 'dark'].includes(value) ? value : null;
  let preference;
  try { preference = themeValue(localStorage.getItem(key)); } catch {}
  const render = () => {
    const dark = (preference || (media.matches ? 'dark' : 'light')) === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', messages.dark);
    button.title = dark ? messages.light : messages.dark;
  };
  button.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(key, preference); } catch {}
    render();
  });
  media.addEventListener('change', render);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      preference = themeValue(event.newValue);
      render();
    }
  });
  render();
  button.hidden = false;
}

function configureLanguages(config, locale, messages) {
  const select = byId('language');
  for (const [tag, { label }] of Object.entries(config.locales)) {
    const option = new Option(label, tag, false, tag === locale);
    option.lang = tag;
    select.add(option);
  }
  setText('language-label', messages.language);
  select.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('lang', select.value);
    location.href = url.href;
  });
  byId('language-control').hidden = select.options.length < 2;
}

function showExamples(messages) {
  setText('prompt-label', messages.prompt);
  const topics = byId('topics');
  for (const [label, prompt] of messages.topics) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      for (const topic of topics.children) topic.setAttribute('aria-pressed', String(topic === button));
      byId('prompt').value = prompt;
      byId('prompt-box').hidden = false;
    });
    topics.append(button);
  }
  byId('examples').hidden = false;
}

function configureAssistant(settings, messages, brandName) {
  const dialog = byId('assistant');
  const launcher = byId('launcher');
  setText('panel-title', brandName);
  setText('launcher-label', messages.open);
  byId('close').setAttribute('aria-label', messages.close);
  launcher.addEventListener('click', () => dialog.showModal());
  launcher.hidden = false;

  if (settings.type === 'preview') {
    setText('panel-description', messages.preview);
    showExamples(messages);
    return;
  }
  if (settings.type === 'link') {
    setText('panel-description', messages.external);
    const link = byId('external-link');
    link.href = settings.url;
    link.textContent = messages.launch;
    link.hidden = false;
    return;
  }

  setText('panel-description', messages.privacy);
  const connect = byId('connect');
  const loadAsset = assetLoader(document);
  connect.textContent = messages.load;
  connect.hidden = false;
  connect.addEventListener('click', async () => {
    connect.disabled = true;
    setText('panel-status', messages.loading);
    try {
      await mountBotpress(settings, { loadAsset, getRuntime: () => window.VdkEdgeWebchat });
      dialog.close();
      launcher.hidden = true;
      setText('status', messages.loaded);
      byId('status').focus();
    } catch {
      setText('panel-status', messages.failed);
      connect.disabled = false;
    }
  });
}

async function start() {
  let loaded;
  try {
    loaded = await loadConfig(base);
  } catch {
    const locale = new URL(location.href).searchParams.get('lang');
    setText('status', (Object.hasOwn(strings, locale) ? strings[locale] : strings.en).configFailed);
    return;
  }
  const { config, fallback } = loaded;
  const locale = chooseLocale(config, new URL(location.href).searchParams.get('lang'));
  const { messages } = config.locales[locale];
  const { brand } = config;
  root.lang = locale;
  root.dir = new Intl.Locale(locale).getTextInfo?.().direction ?? new Intl.Locale(locale).textInfo?.direction ?? 'ltr';
  document.title = brand.name;
  document.querySelector('meta[name=application-name]').content = brand.name;
  document.querySelector('meta[name=description]').content = `${brand.name} | ${brand.organization}. ${messages.description}`;
  document.querySelector('meta[property="og:title"]').content = brand.name;
  document.querySelector('meta[property="og:description"]').content = brand.tagline || messages.description;
  setText('tagline', brand.tagline);
  byId('tagline').hidden = !brand.tagline;
  for (const id of ['page-title', 'brand-name']) setText(id, brand.name);
  byId('brand-home').href = brand.organizationUrl;
  byId('brand-mark').src = brand.logo;
  document.querySelector('link[rel=icon]').href = brand.logo;
  const organization = byId('organization');
  organization.href = brand.organizationUrl;
  organization.textContent = brand.organization;
  organization.hidden = false;
  root.style.setProperty('--primary', brand.primary);
  root.style.setProperty('--accent', brand.accent);
  root.style.setProperty('--on-accent', contrastingInk(brand.accent));
  setText('description', messages.description);
  setText('status', fallback ? messages.fallback : messages.ready);
  configureLanguages(config, locale, messages);
  configureTheme(messages);
  configureAssistant(config.assistant, messages, brand.name);
}

start();
