import { readdir, readFile } from 'node:fs/promises';
import { basename, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const blockedNames = new Set(['.DS_Store', '__MACOSX', 'Thumbs.db', 'node_modules', 'config.local.json']);
const publicText = new Set(['.mjs', '.js', '.json', '.css', '.html', '.md', '.svg', '.yml', '.yaml']);
const patterns = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['common provider credential', /\b(?:sk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{28,}|github_pat_[A-Za-z0-9_]{35,}|xox[baprs]-[A-Za-z0-9-]{16,}|(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{30,})\b/],
  ['credential-like assignment', /\b(?:password|client_secret|api[_-]?key|access[_-]?token)\s*["']?\s*[:=]\s*["'][^"'\n]{12,}["']/i],
  ['email address', /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i],
  ['personal filesystem path', /(?:\/Users\/|\/home\/)[A-Za-z0-9_.-]+\//],
  ['live Botpress endpoint', /https:\/\/[\w.-]+\.botpress\.host\b/i]
];

const root = resolve(process.argv[2] ?? fileURLToPath(new URL('../', import.meta.url)));
const errors = [];
let reviewed = 0;
async function audit(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = resolve(folder, entry.name);
    const path = relative(root, file);
    if (path === '.git' && entry.isDirectory()) continue;
    if (blockedNames.has(entry.name) || entry.name.startsWith('.env') || /\.(?:zip|pem|key|p12|log)$/i.test(entry.name)) {
      errors.push(`${path}: local or private artifact`);
    } else if (entry.isSymbolicLink()) {
      errors.push(`${path}: symbolic link`);
    } else if (entry.isDirectory()) {
      await audit(file);
    } else if (entry.isFile() && (publicText.has(extname(file)) || ['LICENSE', '.gitignore'].includes(basename(file)))) {
      reviewed++;
      const source = await readFile(file, 'utf8');
      if (source.includes('\0')) errors.push(`${path}: binary data in a text file`);
      for (const [label, pattern] of patterns) {
        if (pattern.test(source)) errors.push(`${path}: ${label}`);
      }
    } else {
      errors.push(`${path}: unexpected file type`);
    }
  }
}

await audit(root);
if (errors.length) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log(`Public package audit passed for ${reviewed} files.`);
}
