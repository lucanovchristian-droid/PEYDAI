# Contributing to PanEuropa Youth Diplomatic AI (PEYDAI)

Contributions to accessibility, translations, documentation, tests, and provider compatibility are welcome. Use an issue for changes that affect the configuration format or the trust model.

1. Fork the repository, clone your fork, and create a topic branch from `main`.
2. Run `npm start` with Node.js 22 or later. Start with preview mode.
3. Put deployment-specific settings in the Git-ignored `public/config.local.json`. Use example hosts, fake identifiers and synthetic data in patches and tests.
4. Make a focused change. Keep configuration validation, translations and documentation in sync.
5. Run `npm test`. Run `npm run check` in a clean checkout or public staging directory.
6. Open a pull request with the behaviour changed, verification steps and any accessibility, privacy or integration implications.

The source is in `public/src/`. `config.mjs` validates the public configuration, `strings.mjs` supplies default UI text, `providers.mjs` handles the external widget, and `app.mjs` connects the interface. Add fixture-driven tests for new trust-boundary and failure cases. Tests should run without provider accounts.

Submit only changes and assets you have permission to license under the repository's MIT terms. Keep third-party materials out of patches unless their license is compatible and attribution is documented. Report vulnerabilities through [SECURITY.md](SECURITY.md).
