#!/usr/bin/env node
// Fails (exit 1) if forbidden patterns appear in committed data/content, or in the
// built site when called with `out`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORBIDDEN_ALL as FORBIDDEN, findBase58 } from './sanitize-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2];
const dirs = target === 'out' ? ['out'] : ['data', 'content', 'app', 'components', 'lib', 'public'];
const EXT = target === 'out' ? /\.(html|txt|xml|json|js|css|webmanifest)$/ : /\.(json|md|mdx|ts|tsx|css|txt|svg|xml)$/;

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (EXT.test(e.name)) acc.push(p);
  }
  return acc;
}

let problems = 0;
let scanned = 0;
for (const d of dirs) {
  for (const f of walk(path.join(ROOT, d))) {
    scanned++;
    // Next.js splits a page's flight data across several inline `self.__next_f.push([1,"…"])` scripts at
    // arbitrary offsets, so a string (e.g. an explorer URL) can be cut in two. Rejoin the pieces first: an
    // address split across two scripts is then still caught, and the tail of a tx hash cut off from its
    // `/tx/` prefix is not mistaken for a full address (this broke the build on 2026-12-03).
    // Transaction hashes are public and needed for explorer links: allow them only in the
    // `"tx":"…"` data field and in `/tx/…` explorer URLs.
    const text = fs
      .readFileSync(f, 'utf8')
      .replace(/"\]\)<\/script><script[^>]*>self\.__next_f\.push\(\[1,"/g, '')
      .replace(/(\\?"tx\\?":\\?"|\/tx\/)(0x[0-9a-fA-F]{40,64}|[1-9A-HJ-NP-Za-km-z]{40,90})/g, '$1TXHASH');
    const rel = path.relative(ROOT, f);
    const vendorJs = /[\\/]_next[\\/]static[\\/].*\.js$/.test(f);
    for (const { name, re, text: textOnly } of FORBIDDEN) {
      // Next.js' own polyfills contain an IDN test string in Cyrillic; our data never reaches those chunks.
      if (vendorJs && (name === 'Cyrillic text' || textOnly)) continue;
      const m = re.exec(text);
      if (m) {
        problems++;
        const i = m.index;
        console.error(`FORBIDDEN [${name}] in ${rel}: …${text.slice(Math.max(0, i - 40), i + 40).replace(/\n/g, ' ')}…`);
      }
    }
    // Minified JS chunks contain framework identifiers; only scan text-like files for base58.
    if (!/\.(js|css)$/.test(f)) {
      for (const h of findBase58(text)) {
        problems++;
        console.error(`FORBIDDEN [full base58 address] in ${rel}: ${h}`);
      }
    }
  }
}
// Board prose must not carry internal row cross-references (row ids are only used as slugs).
if (target !== 'out') {
  const board = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'board.json'), 'utf8'));
  for (const r of board.rows) {
    for (const f of ['name', 'money', 'note', 'scope', 'evidence']) {
      if (/\bK\d{3}\b/.test(r[f] || '')) {
        problems++;
        console.error(`FORBIDDEN [internal row reference] in data/board.json ${r.id}.${f}: ${r[f].slice(0, 80)}`);
      }
    }
  }
}
if (problems) {
  console.error(`\nSanitizer: ${problems} problem(s) in ${scanned} files.`);
  process.exit(1);
}
console.log(`Sanitizer: OK (${scanned} files scanned in ${dirs.join(', ')})`);
