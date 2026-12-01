import fs from 'node:fs';
import { createHash } from 'node:crypto';
// Shared sanitizing rules for the data pipeline and the build-time check.

// Public, well-known on-chain program ids that may appear in full.
export const ADDRESS_ALLOWLIST = new Set([
  'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD', // Kamino Lend program (public)
  'MFv2hWf31Z9kbCa1snEPYctwafyhdvnV7FZnsebVacA', // marginfi v2 program (public)
]);

const EVM_OR_SUI = /0x[0-9a-fA-F]{8,}/g;
const BASE58 = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;
const STELLAR = /[CG][A-Z2-7]{55}/g;

const short = (a) => (ADDRESS_ALLOWLIST.has(a) ? a : `${a.slice(0, 6)}…`);

export function shortenAddresses(text) {
  return String(text || '')
    .replace(/([A-Za-z0-9])(0x[0-9a-fA-F]{6,})/g, '$1 $2')
    .replace(/(0x[0-9a-fA-F]{3,6})[….]+[0-9a-fA-F]*/g, '$1…')
    .replace(EVM_OR_SUI, short)
    .replace(STELLAR, short)
    .replace(BASE58, (m) => (/[0-9]/.test(m) && /[a-z]/.test(m) && /[A-Z]/.test(m) ? short(m) : m))
    .replace(/…{2,}/g, '…');
}

export function sanitizeText(text) {
  return shortenAddresses(
    String(text || '')
      .replace(/«[^»]*»/g, '')
      .replace(/[«»]/g, '')
      .replace(/[Ѐ-ӿ]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim(),
  );
}

// Matches any word whose SHA-256 is listed (keeps personal names out of this public file).
function hashedWords(hashes) {
  const set = new Set(hashes);
  const seen = new Map();
  const hit = (w) => {
    if (!seen.has(w)) seen.set(w, set.has(createHash('sha256').update(w).digest('hex')));
    return seen.get(w);
  };
  return {
    exec(text) {
      for (const m of String(text).matchAll(/[A-Za-z]{4,}/g)) {
        if (hit(m[0].toLowerCase())) return { index: m.index };
      }
      return null;
    },
  };
}

// Patterns that must never appear in committed data or in the built site.
// `text: true` patterns are checked in data, content and rendered pages, not in
// minified framework chunks (where generic words such as "worker" are normal).
// Deployment-specific patterns (host names, IPs, service names) are NOT kept here: put
// them in the git-ignored scripts/forbidden.local.json (["regex", ...]) or in the
// SANITIZE_EXTRA_RE environment variable (a CI secret), both read below.
export const FORBIDDEN = [
  { name: 'Cyrillic text', re: /[Ѐ-ӿ]/ },
  { name: 'guillemet quote', re: /[«»]/ },
  { name: 'IPv4 address', re: /(?<![\d.])(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\d.])/, text: true },
  { name: 'server path /opt/', re: /\/opt\// },
  { name: 'local user path', re: /\/Users\// },
  { name: 'api key marker', re: /api[-_]?key/i },
  { name: 'personal identifier', re: hashedWords(['78f145fba4952a0a70332f37c5b5ef86c30a47b28a456dd600c7b7013b312657']) },
  { name: 'telegram', re: /telegram|t\.me\//i },
  { name: 'internal tooling', re: /\b(codex|subagent|coordinator)\b/i },
  { name: 'RPC endpoint', re: /(helius-rpc|quiknode\.pro|alchemy\.com\/v2|rpcpool)/i },
  { name: 'full EVM address', re: /0x[0-9a-fA-F]{40}/ },
  { name: 'full Sui address', re: /0x[0-9a-fA-F]{64}/ },
  { name: 'Stellar contract/account', re: /[CG][A-Z2-7]{55}/ },
  // First-person operations and build plans.
  { name: 'first-person operations', re: /we\s+run\s+a\s+bot|we\s+operate|our (own )?bots?\b|built, not running/i, text: true },
  { name: 'build plan', re: /add to (a |the )?live\b|reuse [^.]{0,40}\bABI\b|second deployment|executor branch|add-on to a|operator policy|\$0 spent|no contact, account|\b\d+(?:\.\d+)?(?:[–-]\d+(?:\.\d+)?)?\s*(?:h|hours?|days?|weeks?) to (?:add|build|implement)\b/i, text: true },
  // Internal process vocabulary and point codes.
  { name: 'process word', re: /\b(verifier|worker)\b|\bbreadth [A-Z]\b|group G\d+\b|§K\d|child of K\d|\bL\d aggregate/i, text: true },
  { name: 'internal token', re: /\bINDEX\b|\bCHEAPEST_CHECK\b|\b[A-Z]+_REVIEWED\b|\(LIVE\)|\bBUILT-OFF\b|\bP\d\.[a-z]\b/, text: true },
];

// Optional private patterns (never committed).
function extraPatterns() {
  const out = [];
  const add = (src, origin) => {
    try {
      out.push({ name: `private pattern (${origin})`, re: new RegExp(src, 'i') });
    } catch {
      console.error(`Ignoring invalid regex from ${origin}`);
    }
  };
  for (const part of String(process.env.SANITIZE_EXTRA_RE || '').split('\n').map((x) => x.trim()).filter(Boolean)) add(part, 'SANITIZE_EXTRA_RE');
  try {
    const f = new URL('./forbidden.local.json', import.meta.url);
    for (const src of JSON.parse(fs.readFileSync(f, 'utf8'))) add(src, 'forbidden.local.json');
  } catch {
    /* no local file */
  }
  return out;
}
export const FORBIDDEN_ALL = [...FORBIDDEN, ...extraPatterns()];

export function findBase58(text) {
  const hits = [];
  for (const m of String(text).matchAll(BASE58)) {
    const s = m[0];
    // Require a mixed-case + digit string to avoid matching ordinary words/identifiers.
    if (/[0-9]/.test(s) && /[a-z]/.test(s) && /[A-Z]/.test(s) && !ADDRESS_ALLOWLIST.has(s)) hits.push(s);
  }
  return hits;
}
