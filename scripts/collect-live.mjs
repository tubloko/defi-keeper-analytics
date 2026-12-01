#!/usr/bin/env node
// Live liquidation collector (no dependencies; Node >= 20).
//
// Reads COMPLETED liquidation events from public chains and writes sanitized, aggregated
// JSON into data/live/. It never collects or publishes positions close to liquidation.
//
// Run hourly by .github/workflows/collect.yml. Fail-soft: a source that errors keeps its
// last good data and records a status; the run still exits 0 unless every source failed.
//
// Environment (all optional):
//   RPC_ETHEREUM, RPC_ARBITRUM, RPC_BASE, RPC_OPTIMISM, RPC_POLYGON  EVM JSON-RPC overrides
//                                      (defaults: keyless public endpoints)
//   SOLANA_RPC_URL                     optional Solana JSON-RPC override (e.g. a keyed endpoint kept as a
//                                      secret). Without it the collector uses keyless public endpoints
//                                      (solana-rpc.publicnode.com, then api.mainnet-beta.solana.com),
//                                      paced to <= 3 requests/s with backoff on 429/5xx
//   SOLANA_MAX_CALLS                   overall Solana request cap per run (default 900 keyless, 4000 keyed)
//   LIVE_BACKFILL_HOURS=24             first-run lookback per EVM chain
//   LIVE_MAX_CHUNKS=120                max getLogs requests per EVM chain per run
//   SOLANA_MAX_SIGS=4000               max signatures listed per Solana program per run
//   SOLANA_MAX_TX                      max transactions fetched per Solana program per run
//                                      (default 150 keyless, 400 keyed)
//   LIVE_ONLY=aave-v3-base,...          restrict to some sources (testing)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'live');
const DAYS_KEPT = 120;
const RECENT_KEPT = 100;
const env = (k, d) => (process.env[k] && process.env[k].trim()) || d;
const num = (k, d) => Number(env(k, d));

// ---------- secret scrubbing: never print or store RPC URLs ----------
const SECRETS = ['SOLANA_RPC_URL', 'RPC_ETHEREUM', 'RPC_ARBITRUM', 'RPC_BASE', 'RPC_OPTIMISM', 'RPC_POLYGON']
  .map((k) => process.env[k])
  .filter(Boolean);
function scrub(msg) {
  let s = String(msg && msg.message ? msg.message : msg);
  for (const sec of SECRETS) s = s.split(sec).join('[rpc]');
  return s.replace(/https?:\/\/[^\s"')]+/g, '[url]').replace(/api[-_]?key=[^\s&"]+/gi, '[key]').slice(0, 200);
}
const log = (...a) => console.log(...a.map(scrub));

// ---------- sources ----------
const AAVE_V3_TOPIC = '0xe413a321e8681d831f4dbccbca790d2952b56f977908e45be37335533e005286'; // LiquidationCall(...)
const EVM = {
  ethereum: { name: 'Ethereum', rpcs: [env('RPC_ETHEREUM', 'https://ethereum-rpc.publicnode.com'), 'https://rpc.mevblocker.io'], blockTime: 12, chunk: 500, llama: 'ethereum', explorer: 'https://etherscan.io' },
  arbitrum: { name: 'Arbitrum', rpcs: [env('RPC_ARBITRUM', 'https://arb1.arbitrum.io/rpc'), 'https://arbitrum-one-rpc.publicnode.com'], blockTime: 0.25, chunk: 5000, llama: 'arbitrum', explorer: 'https://arbiscan.io' },
  base: { name: 'Base', rpcs: [env('RPC_BASE', 'https://base-rpc.publicnode.com'), 'https://mainnet.base.org'], blockTime: 2, chunk: 2000, llama: 'base', explorer: 'https://basescan.org' },
  optimism: { name: 'Optimism', rpcs: [env('RPC_OPTIMISM', 'https://mainnet.optimism.io'), 'https://optimism-rpc.publicnode.com'], blockTime: 2, chunk: 2000, llama: 'optimism', explorer: 'https://optimistic.etherscan.io' },
  polygon: { name: 'Polygon', rpcs: [env('RPC_POLYGON', 'https://polygon-bor-rpc.publicnode.com'), 'https://polygon-rpc.com'], blockTime: 2, chunk: 2000, llama: 'polygon', explorer: 'https://polygonscan.com' },
};
const AAVE_POOL = {
  ethereum: '0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2',
  arbitrum: '0x794a61358D6845594F94dc1DB02A252b5b4814aD',
  base: '0xA238Dd80C259a72e81d7e4664a9801593F98d1c5',
  optimism: '0x794a61358D6845594F94dc1DB02A252b5b4814aD',
  polygon: '0x794a61358D6845594F94dc1DB02A252b5b4814aD',
};

const SOLANA_PROGRAMS = {
  'kamino-solana': { program: 'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD', match: /Instruction: LiquidateObligationAndRedeemReserveCollateral/ },
  'marginfi-solana': { program: 'MFv2hWf31Z9kbCa1snEPYctwafyhdvnV7FZnsebVacA', match: /Instruction: (LendingAccountLiquidate|EndLiquidation)\b/ },
  'jupiter-lend-solana': { program: 'jupr81YtYssSyPt8jbnGuiWon5f6x9TcDEFxYe3Bdzi', match: /Instruction: Liquidate\b/ },
};

export const SOURCES = [
  ...Object.keys(AAVE_POOL).map((c) => ({ id: `aave-v3-${c}`, protocol: 'Aave V3', chain: EVM[c].name, kind: 'evm-aave', chainKey: c, explorer: EVM[c].explorer })),
  { id: 'kamino-solana', protocol: 'Kamino Lend', chain: 'Solana', kind: 'solana', explorer: 'https://solscan.io' },
  { id: 'marginfi-solana', protocol: 'marginfi', chain: 'Solana', kind: 'solana', explorer: 'https://solscan.io' },
  { id: 'jupiter-lend-solana', protocol: 'Jupiter Lend', chain: 'Solana', kind: 'solana', explorer: 'https://solscan.io' },
  // Phase 2 (TODO): not collected yet; pages show "coming soon".
  { id: 'navi-sui', protocol: 'NAVI', chain: 'Sui', kind: 'todo', todo: 'Sui public GraphQL events (LiquidationEvent)' },
  { id: 'suilend-sui', protocol: 'Suilend', chain: 'Sui', kind: 'todo', todo: 'Sui public GraphQL events (LiquidateEvent)' },
  { id: 'morpho-blue-ethereum', protocol: 'Morpho Blue', chain: 'Ethereum', kind: 'todo', todo: 'Morpho Liquidate event on Ethereum/Base' },
  { id: 'dolomite-arbitrum', protocol: 'Dolomite', chain: 'Arbitrum', kind: 'todo', todo: 'Dolomite LogLiquidate event on Arbitrum' },
];

// ---------- http helpers (polite: retry with backoff, small pacing) ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function postJson(url, body, { retries = 4, pace = 120 } = {}) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      await sleep(pace);
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 30000);
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
      clearTimeout(t);
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (j.error) throw new Error(`RPC error ${j.error.code}: ${String(j.error.message).slice(0, 120)}`);
      return j.result;
    } catch (e) {
      lastErr = e;
      await sleep(1000 * 2 ** i);
    }
  }
  throw new Error(scrub(lastErr));
}
async function getJson(url, retries = 3) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'defi-keeper-analytics-collector/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      await sleep(1500 * 2 ** i);
    }
  }
  throw lastErr;
}

// ---------- prices (DefiLlama coins API, keyless) ----------
const priceCache = new Map();
async function prices(keys) {
  const need = [...new Set(keys)].filter((k) => !priceCache.has(k));
  for (let i = 0; i < need.length; i += 60) {
    const batch = need.slice(i, i + 60);
    try {
      const j = await getJson(`https://coins.llama.fi/prices/current/${batch.join(',')}`);
      for (const k of batch) priceCache.set(k, j.coins?.[k] || null);
    } catch (e) {
      log('price batch failed', e);
      for (const k of batch) priceCache.set(k, null);
    }
  }
  return (k) => priceCache.get(k) || null;
}

// Liquidators: counted by a 12-character prefix (0x + 10 hex on EVM; effectively unique, but not a
// full address), displayed shortened (0x + 6 hex on EVM, 6 characters on Solana).
const short = (a) => (a ? String(a).slice(0, String(a).startsWith('0x') ? 8 : 6) : '');
const liqKey = (a) => (a ? String(a).slice(0, 12) : '');
const display = (k) => short(k);
// Cents, but keep sub-cent dust visible instead of rounding it to $0.
const round2 = (x) =>
  x == null || !Number.isFinite(x) ? null : Math.abs(x) > 0 && Math.abs(x) < 0.01 ? Number(x.toPrecision(2)) : Math.round(x * 100) / 100;

// ---------- EVM: Aave V3 LiquidationCall ----------
// Try each configured endpoint in order (primary first, keyless fallback second).
async function evm(c, method, params, opts) {
  let lastErr;
  for (const url of c.rpcs) {
    try {
      return await postJson(url, { jsonrpc: '2.0', id: 1, method, params }, opts);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function collectAave(src, prev) {
  const c = EVM[src.chainKey];
  const head = parseInt(await evm(c, 'eth_blockNumber', []), 16);
  const backfill = Math.ceil((num('LIVE_BACKFILL_HOURS', 24) * 3600) / c.blockTime);
  let from = prev.cursor?.block != null ? prev.cursor.block + 1 : Math.max(0, head - backfill);
  const maxChunks = num('LIVE_MAX_CHUNKS', 120);
  const logs = [];
  let chunks = 0;
  let chunk = c.chunk;
  while (from <= head && chunks < maxChunks) {
    const to = Math.min(head, from + chunk - 1);
    try {
      const r = await evm(c, 'eth_getLogs', [
        { address: AAVE_POOL[src.chainKey], topics: [AAVE_V3_TOPIC], fromBlock: '0x' + from.toString(16), toBlock: '0x' + to.toString(16) },
      ], { retries: 2 });
      logs.push(...r);
      from = to + 1;
      chunks++;
    } catch (e) {
      if (chunk > 100) { chunk = Math.floor(chunk / 2); continue; } // range too large: shrink
      throw e;
    }
  }
  const lastBlock = from - 1;
  // Block timestamps
  const blocks = [...new Set(logs.map((l) => l.blockNumber))];
  const ts = {};
  for (const b of blocks) {
    const blk = await evm(c, 'eth_getBlockByNumber', [b, false]);
    ts[b] = parseInt(blk.timestamp, 16);
  }
  const addr = (t) => '0x' + t.slice(26).toLowerCase();
  const tokenKeys = logs.flatMap((l) => [`${c.llama}:${addr(l.topics[1])}`, `${c.llama}:${addr(l.topics[2])}`]);
  const p = await prices(tokenKeys);
  const events = logs.map((l) => {
    const d = l.data.slice(2);
    const debtRaw = BigInt('0x' + d.slice(0, 64));
    const collRaw = BigInt('0x' + d.slice(64, 128));
    const liquidator = '0x' + d.slice(128 + 24, 192);
    const coll = p(`${c.llama}:${addr(l.topics[1])}`);
    const debt = p(`${c.llama}:${addr(l.topics[2])}`);
    const collAmt = coll ? Number(collRaw) / 10 ** coll.decimals : null;
    const debtAmt = debt ? Number(debtRaw) / 10 ** debt.decimals : null;
    const collUsd = coll ? collAmt * coll.price : null;
    const debtUsd = debt ? debtAmt * debt.price : null;
    return {
      ts: ts[l.blockNumber],
      tx: l.transactionHash,
      collateral: coll?.symbol || short(addr(l.topics[1])) + '…',
      debt: debt?.symbol || short(addr(l.topics[2])) + '…',
      repaidUsd: round2(debtUsd),
      bonusUsd: collUsd != null && debtUsd != null ? round2(collUsd - debtUsd) : null,
      liquidator: short(liquidator),
      liqKey: liqKey(liquidator),
    };
  });
  const backfillStart = new Date(Date.now() - num('LIVE_BACKFILL_HOURS', 24) * 3600 * 1000).toISOString();
  return { events, cursor: { block: lastBlock }, coverageFrom: prev.cursor?.block != null ? null : backfillStart, note: lastBlock < head ? `caught up to block ${lastBlock} of ${head}` : null };
}

// ---------- Solana RPC: optional keyed override, else keyless public endpoints ----------
const SOLANA_KEYED = !!process.env.SOLANA_RPC_URL;
const SOLANA_RPCS = SOLANA_KEYED
  ? [process.env.SOLANA_RPC_URL]
  : ['https://solana-rpc.publicnode.com', 'https://api.mainnet-beta.solana.com'];
// Keyless: <= 3 requests/s overall (one request at a time, >= 340 ms apart).
const SOLANA_PACE = num('SOLANA_PACE_MS', SOLANA_KEYED ? 110 : 340);
let solanaCalls = 0;
const solanaBudgetLeft = () => num('SOLANA_MAX_CALLS', SOLANA_KEYED ? 4000 : 900) - solanaCalls;
async function solanaCall(method, params) {
  let lastErr;
  for (const url of SOLANA_RPCS) {
    if (solanaBudgetLeft() <= 0) throw new Error('Solana per-run request cap reached');
    try {
      solanaCalls++;
      return await postJson(url, { jsonrpc: '2.0', id: 1, method, params }, { pace: SOLANA_PACE, retries: 3 });
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

// ---------- Solana: program liquidations (sampled when busy) ----------
async function collectSolana(src, prev) {
  const cfg = SOLANA_PROGRAMS[src.id];
  const call = solanaCall;
  const until = prev.cursor?.sig;
  const maxSigs = num('SOLANA_MAX_SIGS', SOLANA_KEYED ? 4000 : 2000);
  const firstRunHours = num('LIVE_BACKFILL_HOURS', 24);
  const sigs = [];
  let before;
  while (sigs.length < maxSigs && solanaBudgetLeft() > 1) {
    const page = await call('getSignaturesForAddress', [cfg.program, { limit: 1000, ...(before ? { before } : {}), ...(until ? { until } : {}) }]);
    if (!page.length) break;
    sigs.push(...page);
    before = page[page.length - 1].signature;
    if (!until && page[page.length - 1].blockTime < Date.now() / 1000 - firstRunHours * 3600) break;
    if (page.length < 1000) break;
  }
  const ok = sigs.filter((s) => !s.err);
  const maxTx = num('SOLANA_MAX_TX', SOLANA_KEYED ? 400 : 150);
  const scan = ok.slice(0, maxTx);
  const found = [];
  let scanned = 0;
  for (const s of scan) {
    if (solanaBudgetLeft() <= 0) break;
    scanned++;
    const tx = await call('getTransaction', [s.signature, { maxSupportedTransactionVersion: Number(env('SOLANA_MAX_TX_VERSION', 1)), encoding: 'json', commitment: 'confirmed' }]);
    if (!tx || !tx.meta || tx.meta.err) continue;
    if (!(tx.meta.logMessages || []).some((m) => cfg.match.test(m))) continue;
    found.push({ s, tx });
  }
  // Liquidator net result estimate = signer's token + SOL balance change (after fees).
  const mints = new Set(['So11111111111111111111111111111111111111112']);
  for (const { tx } of found) for (const b of [...(tx.meta.preTokenBalances || []), ...(tx.meta.postTokenBalances || [])]) mints.add(b.mint);
  const p = await prices([...mints].map((m) => `solana:${m}`));
  const sol = p('solana:So11111111111111111111111111111111111111112');
  const events = found.map(({ s, tx }) => {
    const keys = tx.transaction.message.accountKeys;
    const signer = typeof keys[0] === 'string' ? keys[0] : keys[0].pubkey;
    const delta = new Map();
    const add = (bals, sign) => {
      for (const b of bals || []) {
        if (b.owner !== signer) continue;
        const v = Number(b.uiTokenAmount.uiAmountString || 0) * sign;
        delta.set(b.mint, (delta.get(b.mint) || 0) + v);
      }
    };
    add(tx.meta.preTokenBalances, -1);
    add(tx.meta.postTokenBalances, +1);
    let usd = 0;
    let priced = true;
    const syms = [];
    for (const [mint, v] of delta) {
      if (Math.abs(v) < 1e-12) continue;
      const pr = p(`solana:${mint}`);
      if (!pr) { priced = false; continue; }
      usd += v * pr.price;
      syms.push(pr.symbol);
    }
    const lamports = (tx.meta.postBalances[0] - tx.meta.preBalances[0]) / 1e9;
    if (sol) usd += lamports * sol.price;
    return {
      ts: s.blockTime || tx.blockTime,
      tx: s.signature,
      collateral: syms.slice(0, 2).join('/') || '—',
      debt: '—',
      repaidUsd: null,
      bonusUsd: priced ? round2(usd) : null,
      liquidator: short(signer),
      liqKey: liqKey(signer),
    };
  });
  // Coverage starts at the oldest transaction actually read (not the oldest listed signature).
  const oldest = scanned ? scan[scanned - 1].blockTime : sigs.length ? sigs[sigs.length - 1].blockTime : null;
  return {
    events,
    cursor: { sig: ok[0]?.signature || sigs[0]?.signature || until },
    sampled: scanned < ok.length,
    coverageFrom: until || !oldest ? null : new Date(oldest * 1000).toISOString(),
    note: scanned < ok.length ? `sampled ${scanned} of ${ok.length} program transactions this run (lower bound)` : null,
  };
}

// ---------- aggregation ----------
const day = (ts) => new Date(ts * 1000).toISOString().slice(0, 10);
function merge(prev, res, now) {
  const daily = { ...(prev.daily || {}) };
  const seen = new Set((prev.recent || []).map((e) => e.tx));
  const fresh = res.events.filter((e) => e.ts && !seen.has(e.tx));
  for (const e of fresh) {
    const d = (daily[day(e.ts)] ||= { count: 0, repaidUsd: 0, bonusUsd: 0, liqCount: {} });
    d.count++;
    d.repaidUsd = round2(d.repaidUsd + (e.repaidUsd || 0));
    d.bonusUsd = round2(d.bonusUsd + (e.bonusUsd || 0));
    d.liqCount = d.liqCount || {};
    const k = e.liqKey || e.liquidator;
    d.liqCount[k] = (d.liqCount[k] || 0) + 1;
  }
  const cutoff = day(now / 1000 - DAYS_KEPT * 86400);
  for (const k of Object.keys(daily)) if (k < cutoff) delete daily[k];
  const recent = [...fresh.map(({ liqKey: _k, ...e }) => e), ...(prev.recent || [])].sort((a, b) => b.ts - a.ts).slice(0, RECENT_KEPT);
  return { daily, recent, added: fresh.length };
}

function totals(daily, nowSec, days) {
  const from = day(nowSec - days * 86400);
  let count = 0, repaidUsd = 0, bonusUsd = 0;
  const liq = {};
  for (const [d, v] of Object.entries(daily)) {
    if (d <= from) continue;
    count += v.count; repaidUsd += v.repaidUsd; bonusUsd += v.bonusUsd;
    for (const [a, n] of Object.entries(v.liqCount || {})) liq[a] = (liq[a] || 0) + n;
  }
  const top = Object.entries(liq).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, n]) => ({ liquidator: display(a), count: n, share: count ? round2(n / count) : 0 }));
  return { count, repaidUsd: round2(repaidUsd), bonusUsd: round2(bonusUsd), uniqueLiquidators: Object.keys(liq).length, top };
}

// ---------- main ----------
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const only = env('LIVE_ONLY', '').split(',').filter(Boolean);
  const now = Date.now();
  const nowSec = Math.floor(now / 1000);
  let attempted = 0, failed = 0;
  const index = [];
  for (const src of SOURCES) {
    const file = path.join(OUT, `${src.id}.json`);
    const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    const meta = { id: src.id, protocol: src.protocol, chain: src.chain, explorer: src.explorer || null, phase: src.kind === 'todo' ? 2 : 1 };
    let status = prev.status || { state: src.kind === 'todo' ? 'planned' : 'pending' };
    let data = { daily: prev.daily || {}, recent: prev.recent || [], cursor: prev.cursor || null, updatedAt: prev.updatedAt || null, coverageFrom: prev.coverageFrom || null, sampled: !!prev.sampled };
    if (src.kind !== 'todo' && (!only.length || only.includes(src.id))) {
      try {
        const res = src.kind === 'evm-aave' ? await collectAave(src, prev) : await collectSolana(src, prev);
        if (res.skipped) {
          status = { state: prev.updatedAt ? 'stale' : 'not-configured', note: res.skipped };
        } else {
          attempted++;
          const m = merge(prev, res, now);
          data = {
            daily: m.daily,
            recent: m.recent,
            cursor: res.cursor,
            updatedAt: new Date(now).toISOString(),
            // Start of continuous coverage: set on the first successful run, kept afterwards.
            coverageFrom: prev.coverageFrom || res.coverageFrom || new Date(now).toISOString(),
            sampled: !!prev.sampled || !!res.sampled,
          };
          status = { state: 'ok', note: res.note, addedLastRun: m.added };
          log(`${src.id}: +${m.added} events${res.note ? ` (${res.note})` : ''}`);
        }
      } catch (e) {
        attempted++; failed++;
        status = { state: prev.updatedAt ? 'stale' : 'error', note: `last run failed: ${scrub(e)}` };
        log(`${src.id}: FAILED ${scrub(e)}`);
      }
    } else if (src.kind === 'todo') {
      status = { state: 'planned', note: `Phase 2: ${src.todo}` };
    }
    const summary = { d1: totals(data.daily, nowSec, 1), d7: totals(data.daily, nowSec, 7), d30: totals(data.daily, nowSec, 30) };
    const cov = { coverageFrom: data.coverageFrom, sampled: data.sampled };
    const out = { ...meta, status, updatedAt: data.updatedAt, ...cov, cursor: data.cursor, summary, daily: data.daily, recent: data.recent };
    fs.writeFileSync(file, JSON.stringify(out) + '\n');
    index.push({ ...meta, status, updatedAt: data.updatedAt, ...cov, summary: { d1: summary.d1, d7: summary.d7, d30: summary.d30 } });
  }
  const latest = index.map((s) => s.updatedAt).filter(Boolean).sort().pop() || null;
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ updatedAt: latest, sources: index }, null, 1) + '\n');
  log(`done: ${attempted} attempted, ${failed} failed`);
  if (attempted > 0 && failed === attempted) process.exit(1);
}

main().catch((e) => {
  log('fatal', e);
  process.exit(1);
});
