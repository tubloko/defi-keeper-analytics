#!/usr/bin/env node
// Builds sanitized public JSON from private research markdown.
//
// Usage:
//   KEEPER_RESEARCH_DIR=/path/to/research node scripts/build-data.mjs
//   node scripts/build-data.mjs --src /path/to/research
//
// The source folder is expected to contain one markdown "card" per protocol row in
// `<src>/cards/K###.md`. Only a small set of factual fields is extracted; everything
// else (decisions, internal notes, operational details) is dropped. The output in
// `data/` is committed, so the site builds without access to the private sources.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeText, shortenAddresses } from './sanitize-lib.mjs';

const args = process.argv.slice(2);
const srcArg = args.indexOf('--src');
const SRC = srcArg >= 0 ? args[srcArg + 1] : process.env.KEEPER_RESEARCH_DIR;
if (!SRC) {
  console.error('Set KEEPER_RESEARCH_DIR or pass --src <dir>. The committed data/ is used by the site as-is.');
  process.exit(1);
}
const CARDS = path.join(SRC, process.env.KEEPER_CARDS_SUBDIR || 'cards');
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const AS_OF = process.env.DATA_AS_OF || '2026-12-01';

// Internal status -> public label + group key.
const STATUS = {
  // Rows studied in depth are published under one neutral label; no operational detail.
  LIVE: { key: 'monitored', label: 'Monitored', order: 1 },
  'BUILT-OFF': { key: 'monitored', label: 'Monitored', order: 1 },
  RESEARCH: { key: 'review', label: 'Under review', order: 3 },
  PENDING: { key: 'review', label: 'Under review', order: 3 },
  WATCH: { key: 'monitoring', label: 'Watch list', order: 4 },
  DEFERRED: { key: 'hold', label: 'On hold', order: 5 },
  PARK: { key: 'notpursued', label: 'Not pursued', order: 6 },
  DEAD: { key: 'inactive', label: 'Inactive', order: 7 },
  CLOSED: { key: 'closed', label: 'Closed to outside liquidators', order: 8 },
};

const ACCESS = {
  OPEN: 'Open to anyone',
  CLOSED: 'Closed / permissioned',
  CONDITIONAL: 'Conditional',
  UNKNOWN: 'Not verified',
  MIXED: 'Mixed',
};

// Internal process vocabulary, cross-references and build plans. Applied to every text
// field (money, scope, note, evidence); scripts/sanitize-lib.mjs FORBIDDEN mirrors it.
const PROCESS_CS = /\bINDEX\b|\bCHEAPEST_CHECK\b|\b[A-Z]+_REVIEWED|\bLIVE\b|\bDEAD\b|\bP\d\.\w|\bL\d\b|\bN\d\d\b|\bK\d{3}/;
const PROCESS_CI = new RegExp(
  [
    '\\bverifier\\b', '\\bworker\\b', '\\bbreadth\\b', 'group G\\d', '§', 'add-on', 'executor branch', '\\breuse\\b',
    'second deployment', 'add to live', 'operator policy', '\\$0 spent', 'no contact', 'no funds', 'child of',
    'new-mechanics', 'not inherited', 'separate rows?\\b',
    '\\d\\s*(h|hours?|days?|weeks?) (to|of) (add|build|implement|code|wire|port)', '\\bto (add|build|implement) ',
  ].join('|'),
  'i',
);
const PROCESS = { test: (s) => PROCESS_CS.test(s) || PROCESS_CI.test(s) };

// Clauses/sentences matching this are dropped from free-text notes: decisions, our own
// operations, internal process vocabulary.
const DROP = new RegExp(
  [
    '\\buser\\b', '\\bagent', '\\bopus\\b', '\\bcodex\\b', '\\breview', '\\bkrok', '\\bhost\\b', '\\bvps\\b',
    'keeper-', '\\btip\\b', '\\btips? cap', '\\bcaps?\\b', '\\bbalance', '\\bour\\b', '\\bours\\b', '\\bwe\\b',
    '\\bus\\b', '\\bown\\b', 'telegram', 'paid[- ]key', 'api key', '\\bkey\\b', 'bloxroute', 'private mempool',
    'deadline', '\\bpid\\b', 'ssh', 'wallet', '\\bburn', '\\bstop\\b', '\\blane-?[a-e]\\b', '\\bP\\d', '\\bL\\d',
    'step ?0', '\\bcard', '\\bboard', 'recommend', '\\barmed\\b', '\\barm\\b', '\\bpilot', '\\bbuild', '\\bbuilt',
    'dry[- ]?run', '\\bdry\\b', 'shadow', 'listener', 'journal', '\\bsim\\b', 'for-us', 'decid', 'decision',
    'approv', '\\bgo\\b', 'night', 'workflow', 'gate', 'rank', 'phase', '\\bplan\\b', 'budget', '\\bcost to',
    '\\bpay for', '\\bbuy', 'purchase', '\\bcapital', 'kyc', 'kyb', 'jurisdiction', 'company',
    '\\bdraft', '\\bsend', '\\bsender', '\\bqueue', 'helius', 'quicknode', 'alchemy', 'triton', 'rpc',
    '\\bms\\b', '\\d\\s?ms\\b', '\\d(\\.\\d+)?\\s?s\\b', 'latency', 'checkpoint', 'resume', 'pause',
    'deferred', 'park', '\\bwatch\\b', 'pending', '\\btodo', 'unreviewed', 'phase', 'stop rule', '\\bfile',
    '\\.md\\b', 'README', 'REVIEW', '\\bcorrect', 'redo', 'repeat', '^next\\b', '\\bnext:', '\\bdo not\\b',
    'candidate', 'listen', '^none$', 'priority', 'focus', 'leaning',
  ].join('|'),
  'i',
);
const dropped = (s) => DROP.test(s) || PROCESS.test(s);

const stripMd = (s) =>
  s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links
    .replace(/`/g, ' ')
    .replace(/\*\*|__/g, '')
    .replace(/«[^»]*»/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// Internal labels that prefix otherwise factual sentences.
const stripLabels = (s) => s.replace(/\b(breadth [A-Z]\d*|verifier(?: sample)?|CHEAPEST_CHECK|conflict)\s*[:.]\s*/gi, '');

function cleanClauses(text, sep = /;\s+/) {
  if (!text) return '';
  const parts = stripMd(text)
    .split(sep)
    .map((p) => p.trim())
    .filter((p) => p && !dropped(p));
  return sanitizeText(parts.join('; ')).replace(/^[;,.\s]+|[;,\s]+$/g, '');
}

function cleanParens(text) {
  // Drop parenthetical asides that carry internal notes.
  return text.replace(/\(([^()]*)\)/g, (m, inner) => (dropped(inner) ? '' : m)).replace(/\s{2,}/g, ' ');
}

function cleanSentences(text, maxSentences = 4, maxChars = 650) {
  const plain = cleanParens(stripLabels(stripMd(text)));
  const sentences = plain
    .split(/(?<=[.!?])\s+(?=[A-Z0-9$≈])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20 && !dropped(s));
  let out = '';
  for (const s of sentences.slice(0, maxSentences)) {
    if ((out + ' ' + s).length > maxChars) break;
    out = out ? `${out} ${s}` : s;
  }
  return sanitizeText(out);
}

// Money cell: keep market-wide figures, drop our-share / simulated / timing clauses.
const MONEY_DROP = /\bours?\b|\bsim\b|for-us|\bnet ≈.*\bus\b|\d(\.\d+)?\s?s\b|\bms\b|\bbid ceiling|\bcap\b/i;
// Rows studied in depth: keep market-wide gross (G) figures only. Residual, net and
// lane-specific figures are dropped so nothing on those rows reads as anyone's income.
function grossOnly(money) {
  return money
    .split(/;\s+/)
    .filter((p) => /\bG\b/.test(p) && !/\b(R|N)\b|residual|\bnet\b|reachable|lane|-key\b|keyless|keyed/i.test(p))
    .join('; ');
}

function cleanMoney(text) {
  if (!text) return '';
  const parts = stripMd(text)
    .split(/;\s+/)
    .map((p) => p.trim())
    .filter((p) => p && !MONEY_DROP.test(p) && !PROCESS.test(p) && !/\buser\b|recommend/i.test(p));
  return sanitizeText(cleanParens(parts.join('; '))).trim();
}

// First dollar amount in the cell, for sorting (approximate).
function headlineUsd(text) {
  const m = /\$\s?([\d,]+(?:\.\d+)?)(?:\s?[–-]\s?\$?[\d,.]+)?\s?([kKmMbB])?\b/.exec(text || '');
  if (!m) return null;
  let v = parseFloat(m[1].replace(/,/g, ''));
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] || '').toLowerCase()] || 1;
  return Math.round(v * mult);
}

// Child rows are named "<protocol> — extra route" in the source; publish the action instead.
const ROUTE = {
  'K002-01': 'SVR update route', 'K010-01': 'compounder initiator', 'K020-01': 'absorb only',
  'K027-01': 'V6 partial liquidation', 'K059-01': 'default-executor message delivery', 'K061-01': 'v1 trove liquidation',
  'K062-01': 'official liquidator wrappers', 'K062-02': 'PublicLiquidator gated markets', 'K067-01': 'Atlas SVR solver route',
  'K067-02': 'RedStone OEV early update', 'K079-01': 'forced exercise', 'K082-01': 'order execution fee',
  'K082-02': 'oracle and vault upkeep', 'K085-01': 'standalone price updates', 'K087-01': 'push relayer',
  'K091-01': 'self-liquidation and replacement', 'K095-01': 'wS/USDC hook', 'K095-02': 'wS/beS hook',
  'K097-01': 'Dog.bark keeper incentive', 'K111-01': 'generic keeper forwarding',
};
function publicName(id, name, chain) {
  let n = name.replace(/\s+—\s+extra route$/i, ROUTE[id] ? ` — ${ROUTE[id]}` : ' — alternative route');
  n = n.replace(/closed\/dead/gi, 'closed or inactive').replace(/^Breadth [A-Z]\s+dead\b/i, 'Inactive').replace(/^Breadth [A-Z]\s+(.)/, (m, c) => c.toUpperCase());
  return n;
}

function parseCard(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const lines = raw.split('\n');
  const title = /^#\s+(\S+)\s+—\s+(.*)$/.exec(lines[0] || '');
  if (!title) return null;
  const id = title[1];
  const name = sanitizeText(stripMd(title[2]));
  const statusLine = lines.find((l) => l.startsWith('Board status:')) || '';
  const st = /Board status:\s*\*\*([A-Z-]+)\*\*/.exec(statusLine);
  const internal = boardStatus.get(id) || (st ? st[1] : 'PENDING');
  const chainM = /·\s*chain:\s*([^·]+)/.exec(statusLine);
  let chain = sanitizeText(stripMd(chainM ? chainM[1] : '')) || 'unknown';
  if (/^tron$/i.test(chain)) chain = 'Tron';
  if (/^(unset|n\/a)$/i.test(chain)) chain = 'unknown';
  const moneyLine = (lines.find((l) => l.startsWith('Money (market-wide')) || '').replace(/^Money[^:]*:\s*/, '');
  const blockerLine = (lines.find((l) => l.startsWith('Blocker / next:')) || '').replace(/^Blocker \/ next:\s*/, '');
  const field = (name) => {
    const l = lines.find((x) => x.startsWith(`| ${name} |`));
    return l ? l.split('|').slice(2, -1).join('|').trim() : '';
  };
  const scope = sanitizeText(
    cleanParens(stripMd(field('Scope')))
      .split(/;\s+|\s+—\s+/)
      .map((p) => p.trim())
      .filter((p) => p && !PROCESS.test(p))
      .join('; '),
  ).replace(/[\s,;]+$/, '');
  const filterRaw = stripMd(field('Filter')).toUpperCase().split(/[\s(—,;]/)[0];
  const access = ACCESS[filterRaw] || (internal === 'CLOSED' ? ACCESS.CLOSED : ACCESS.UNKNOWN);

  // Evidence: first bullets under "## Evidence notes".
  let evidence = '';
  const evIdx = lines.findIndex((l) => l.startsWith('## Evidence notes'));
  if (evIdx >= 0) {
    const bullets = [];
    for (let i = evIdx + 1; i < lines.length && !lines[i].startsWith('## '); i++) {
      if (lines[i].startsWith('- ')) bullets.push(lines[i].slice(2).replace(/^[^:]{0,80}\):\s*|^[^:]{0,60}:\s*/, ''));
    }
    for (const b of bullets.slice(0, 3)) {
      const s = cleanSentences(b, 3, 500);
      if (s) evidence = evidence ? `${evidence} ${s}` : s;
      if (evidence.length > 450) break;
    }
  }

  const s = STATUS[internal] || STATUS.PENDING;
  const sensitive = internal === 'LIVE' || internal === 'BUILT-OFF';
  const money = sensitive ? grossOnly(cleanMoney(moneyLine)) : cleanMoney(moneyLine);
  return {
    id,
    slug: id.toLowerCase(),
    name: publicName(id, name, chain),
    chain,
    status: s.key,
    statusLabel: s.label,
    statusOrder: s.order,
    access,
    money: money || 'not measured',
    moneySortUsd: headlineUsd(money),
    note: sensitive ? '' : cleanClauses(blockerLine, /;\s+|(?<=\.)\s+/),
    scope: shortenAddresses(scope),
    evidence: sensitive ? '' : evidence,
  };
}

// Board status (authoritative grouping) from <src>/board.md section headings.
const boardStatus = new Map();
const BOARD = path.join(SRC, process.env.KEEPER_BOARD_FILE || 'board.md');
if (fs.existsSync(BOARD)) {
  let section = null;
  for (const line of fs.readFileSync(BOARD, 'utf8').split('\n')) {
    const h = /^##\s+([A-Z-]+)\s+\(\d+\)/.exec(line);
    if (h) section = h[1];
    const id = /^[|-]\s*\[(K\d{3}(?:-\d+)?)\]/.exec(line);
    if (id && section && STATUS[section]) boardStatus.set(id[1], section);
  }
}

const files = fs
  .readdirSync(CARDS)
  .filter((f) => /^K\d{3}(-\d+)?\.md$/.test(f))
  .sort();
const rows = files.map((f) => parseCard(path.join(CARDS, f))).filter(Boolean);
rows.sort((a, b) => a.statusOrder - b.statusOrder || a.id.localeCompare(b.id, 'en', { numeric: true }));

const counts = {};
for (const r of rows) counts[r.status] = (counts[r.status] || 0) + 1;
const chains = [...new Set(rows.map((r) => r.chain))].sort((a, b) => a.localeCompare(b));

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(
  path.join(OUT, 'board.json'),
  JSON.stringify({ asOf: AS_OF, total: rows.length, counts, chains, rows }, null, 1) + '\n',
);
console.log(`board.json: ${rows.length} rows, ${chains.length} chains`, counts);
