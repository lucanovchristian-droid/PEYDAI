# Security policy — PanEuropa Youth Diplomatic AI (PEYDAI)

## Reporting

Open a private report through the [repository security page](https://github.com/lucanovchristian-droid/peydai/security) if GitHub private vulnerability reporting is enabled. Otherwise use the public contact information on the [PEYDN website](https://peydn.org/) to request a private reporting channel. Do not post exploit details, credentials, or personal data in a public issue.

Please provide the affected commit or release, the relevant configuration with its sensitive details removed, impact, and concise reproduction steps. Use synthetic data. The maintainer will review reports for the current code on `main` and coordinate a fix and disclosure when appropriate. For vulnerabilities in a hosted model, a bot workflow or the vendor runtime, use the relevant provider's reporting channel as well.

## Trust boundaries

- Preview mode uses local UI and sample prompts. Theme preferences are stored in the browser.
- Hosted-link mode sends visitors to their chosen provider, which controls authentication, conversation handling and retention.
- The Edge adapter fetches the public bot configuration and runs the provider's JavaScript in the page after the visitor activates it. Use a provider you trust and preferably a dedicated origin for the assistant page. Set an appropriate Content Security Policy on deployment and allow only the origins your configured runtime requires.
- A browser configuration file and every file in `public/` may be downloaded. Keep all keys, passwords, private prompts, conversations and knowledge-base exports outside that directory.
- `npm run audit:release` flags common credential formats, contact addresses, local paths, private files and unexpected file types. Combine it with a manual review before each public release.

If a secret has ever been committed or shared, revoke or rotate it and review the repository's history and copies. Removing it from the latest working tree alone is insufficient.
