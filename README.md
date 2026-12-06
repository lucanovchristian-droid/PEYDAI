# PanEuropa Youth Diplomatic AI (PEYDAI)

**Artificial Intelligence for the Next Generation of European Leaders.**

PEYDAI is an early-stage technology initiative of **PEYDN (Youth Paneuropa)**, the youth wing of **PanEuropa Bulgaria**. The project aims to make digital and AI tools easier to use in youth organisations, schools and civic communities in Bulgaria and across Europe. See the [PEYDN website](https://peydn.org/) for the initiative's organisational context.

## What works today

- A responsive web page and floating assistant launcher in Bulgarian, English and French.
- Light and dark themes that follow the device setting and remember a visitor's manual choice.
- A local preview with selectable example prompts for civic education, youth initiatives and European cooperation.
- Integration with compatible Botpress Edge Webchat deployments or a link to another hosted assistant.
- Public configuration for the name, organisation, logo, colours, supported languages and provider.

The local preview uses built-in prompts and runs without an AI service or credentials. AI responses, bot workflows, prompts configured in the provider, any knowledge base and any conversation history belong to the selected external service. The public project is the website interface and integration code.

Event or volunteer management and wider tools for youth collaboration are ideas for future development. See the [roadmap](ROADMAP.md).

## Run locally

Install Node.js 22 or later. This project has no npm dependencies.

```sh
npm start
```

Open [http://127.0.0.1:8252/](http://127.0.0.1:8252/). Use `npm start -- 8300` for another port. The local server also redirects `/ai/?lang=fr` to `/?lang=fr`.

```sh
npm test              # automated tests
npm run check         # tests and public-package audit on a clean checkout
```

## Configure for your organisation

```sh
cp public/config.example.json public/config.local.json
```

Edit the copy and reload. The application uses the local configuration when present and falls back to the bundled preview otherwise. The override contains **browser-readable settings only**. Git ignores it, but a deployed copy is visible to visitors.

| Setting | What to change |
| --- | --- |
| `brand.name`, `brand.tagline`, `brand.organization`, `brand.organizationUrl` | Page name, optional slogan, organisation label and link |
| `brand.logo` | A file you have rights to use, inside `public/assets/`, such as `./assets/mark.svg` |
| `brand.primary` and `brand.accent` | Six-digit hex colours. The neutral mark has its own colours |
| `defaultLocale` and `locales` | Enabled languages and the default. The URL can use `?lang=fr` |
| `locales.<locale>.messages` | Overrides for the message keys in `public/src/strings.mjs`, including `topics` as pairs of labels and prompts. New locales fall back to English copy |
| `assistant` | One of the provider configurations below |

### Assistant providers

The following fragments replace the `assistant` value in the configuration file.

**Preview** runs entirely in the browser with example prompts.

```json
{ "type": "preview" }
```

**Hosted link** works with any HTTPS assistant that has a shareable web URL. The visitor opens it in a separate tab.

```json
{ "type": "link", "url": "https://assistant.example.org/" }
```

**Botpress Edge** uses a compatible deployment with a public configuration endpoint and the `VdkEdgeWebchat.mount` runtime used by the existing PEYDAI website integration.

```json
{
  "type": "botpress-edge",
  "baseUrl": "https://runtime.example.org",
  "botId": "your-public-bot-id"
}
```

The runtime must make `/edge/bots/{botId}/config` available to the page's origin via CORS, return a `webchat` object, and serve `/edge/webchat.css` and `/edge/webchat.js`. The loader starts after the visitor chooses **Load chat**. A Botpress configuration that provides a hosted chat link can use the hosted-link option. Compatibility with an arbitrary Botpress embed snippet is outside the current adapter.

Only point the Edge adapter at a runtime you trust to execute JavaScript in your site. Keep model API keys, bot credentials, and server-side configuration with your provider. See [SECURITY.md](SECURITY.md) for reporting and deployment guidance.

## Deploy

Serve `public/` over HTTPS with a static host. Serve `.mjs` as JavaScript and `.json` as JSON. Paths are relative to the application, so a subdirectory works. Configure the static host to return a real 404 for missing files. If moving an existing `/ai/` URL, configure the corresponding redirect at your host.

Deploy `config.local.json` only when intentionally providing a public configuration. Review its contents and your provider's privacy and retention settings before enabling a live assistant, especially for deployments used by students. The bundled Node server is a local preview.

## Contribute and license

Read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md). Changes are tracked in [CHANGELOG.md](CHANGELOG.md). The public source uses the [MIT license](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for material and service boundaries.
