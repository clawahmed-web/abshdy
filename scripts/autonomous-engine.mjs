import { readFile, mkdir, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const STATE_DIR = path.join(homedir(), '.abshdy-autonomous-engine');
const STATE_FILE = path.join(STATE_DIR, 'state.json');

export function parseLedger(markdown) {
  const items = [];
  const seenIds = new Set();
  for (const line of markdown.split(/\r?\n/)) {
    const match = line.match(/^\s*(\d+)\.\s+\[([ x~])\]\s+(.*)$/i);
    if (!match) continue;
    const id = Number(match[1]);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new Error(`Invalid checklist item ID: ${match[1]}`);
    }
    if (seenIds.has(id)) {
      throw new Error(`Duplicate checklist item ID: ${id}`);
    }
    const title = match[3].trim();
    if (!title) {
      throw new Error(`Missing checklist item title for ID: ${id}`);
    }
    seenIds.add(id);
    const marker = match[2].toLowerCase();
    items.push({
      id,
      status: marker === 'x' ? 'verified' : marker === '~' ? 'partial' : 'not-started',
      title
    });
  }
  return items;
}

export function summarizeLedger(items) {
  const counts = { total: items.length, verified: 0, partial: 0, notStarted: 0 };
  for (const item of items) {
    if (item.status === 'verified') counts.verified += 1;
    else if (item.status === 'partial') counts.partial += 1;
    else counts.notStarted += 1;
  }
  const next = items.find(item => item.status !== 'verified') ?? null;
  return { ...counts, next };
}

export function extractNextAction(patchNote) {
  const lines = patchNote.split(/\r?\n/);
  const index = lines.findIndex(line => /^\s*Next:/i.test(line));
  if (index < 0) return null;
  return lines.slice(index).join(' ').replace(/^\s*Next:\s*/i, '').trim() || null;
}

async function readText(relativePath, fallback = '') {
  try { return await readFile(path.isAbsolute(relativePath) ? relativePath : path.join(ROOT, relativePath), 'utf8'); }
  catch { return fallback; }
}

function gitValue(args) {
  try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}

async function probeOllama() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  try {
    const response = await fetch('http://127.0.0.1:11434/api/version', { signal: controller.signal });
    if (!response.ok) return { reachable: false, reason: `HTTP ${response.status}` };
    const body = await response.json().catch(() => ({}));
    return { reachable: true, version: typeof body.version === 'string' ? body.version : 'unknown' };
  } catch {
    return { reachable: false, reason: 'Ollama is not reachable on loopback (optional for verification)' };
  } finally {
    clearTimeout(timeout);
  }
}

async function collectStatus({ doctor = false } = {}) {
  const [ledgerText, statusText, agentsText, latestNote] = await Promise.all([
    readText('patches/README.md'),
    readText('PROJECT_STATUS.md'),
    readText('AGENTS.md'),
    readText('patches/PATCH-068-R9.md')
  ]);
  const items = parseLedger(ledgerText);
  const summary = summarizeLedger(items);
  const head = gitValue(['rev-parse', 'HEAD']);
  const branch = gitValue(['branch', '--show-current']);
  const dirty = gitValue(['status', '--porcelain']);
  const runtime = {
    node: process.version,
    nodeSupported: Number(process.versions.node.split('.')[0]) >= 20,
    gitAvailable: Boolean(head),
    branch,
    head,
    workingTreeClean: dirty === '',
    ollama: doctor ? await probeOllama() : undefined
  };
  const result = {
    project: 'Abshdy AI V120',
    mode: doctor ? 'hybrid-local-diagnostics' : 'ledger-status',
    generatedAt: new Date().toISOString(),
    runtime,
    progress: summary,
    latestPatch: 'PATCH-068-R9',
    latestPatchNextAction: extractNextAction(latestNote),
    policy: {
      localInferenceOnly: /local-only architecture/i.test(agentsText),
      generatedCodeExecution: 'disabled-pending-owner-review-of-Docker-runner',
      remoteOllamaAllowed: false,
      autoMergeToMain: false
    },
    notes: [
      'This engine currently plans, checkpoints and verifies; it does not autonomously write or execute AI-generated source code.',
      'The local runner is expected to remain a least-privilege Windows self-hosted GitHub Actions runner.',
      'Physical handset, microphone, acoustic TTS and real model-quality checks remain separate acceptance gates.'
    ],
    statusFilePresent: statusText.length > 0
  };
  await mkdir(STATE_DIR, { recursive: true });
  const previous = await readText(STATE_FILE);
  let previousState = null;
  try { previousState = previous ? JSON.parse(previous) : null; } catch {}
  const checkpoint = {
    schemaVersion: 1,
    repository: 'clawahmed-web/abshdy',
    branch,
    head,
    generatedAt: result.generatedAt,
    verifiedItems: summary.verified,
    partialItems: summary.partial,
    notStartedItems: summary.notStarted,
    nextItemId: summary.next?.id ?? null,
    previousHead: previousState?.head ?? null
  };
  const temp = STATE_FILE + '.tmp';
  await writeFile(temp, JSON.stringify(checkpoint, null, 2) + '\n', { mode: 0o600 });
  await rename(temp, STATE_FILE);
  result.checkpoint = { path: STATE_FILE, previousHead: checkpoint.previousHead };
  return result;
}

async function main() {
  const command = process.argv[2] ?? 'status';
  const json = process.argv.includes('--json');
  if (!['status', 'doctor', 'resume'].includes(command)) {
    process.stderr.write('Usage: node scripts/autonomous-engine.mjs [status|doctor|resume] [--json]\n');
    process.exitCode = 2;
    return;
  }
  const result = await collectStatus({ doctor: command === 'doctor' });
  if (command === 'resume') {
    result.resume = {
      message: 'Checkpoint loaded and refreshed. Continue from the first non-verified ledger item after reviewing latestPatchNextAction.',
      nextItem: result.progress.next
    };
  }
  if (json) process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  else {
    process.stdout.write(`Abshdy Autonomous Engine — ${command}\n`);
    process.stdout.write(`Branch: ${result.runtime.branch ?? 'unknown'} | HEAD: ${result.runtime.head ?? 'unknown'}\n`);
    process.stdout.write(`Ledger: ${result.progress.verified}/${result.progress.total} verified, ${result.progress.partial} partial, ${result.progress.notStarted} not started\n`);
    process.stdout.write(`Next ledger item: ${result.progress.next ? `#${result.progress.next.id} ${result.progress.next.title}` : 'none'}\n`);
    process.stdout.write(`Latest recovery guidance: ${result.latestPatchNextAction ?? 'review latest patch note'}\n`);
    if (result.runtime.ollama) process.stdout.write(`Ollama: ${result.runtime.ollama.reachable ? 'reachable' : 'not reachable'}\n`);
    process.stdout.write('Code generation/application: disabled until the local Docker execution boundary is reviewed and explicitly enabled.\n');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write(`Autonomous Engine error: ${error.message}\n`);
    process.exitCode = 1;
  });
}
