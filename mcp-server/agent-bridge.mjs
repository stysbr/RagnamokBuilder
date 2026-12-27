#!/usr/bin/env node
/**
 * Ragnamok Builder — Local CLI Agent Bridge (zero dependencies).
 * Listens strictly on 127.0.0.1:4177 and forwards element prompts from the
 * Visual Builder UI to locally installed `agy` or `hermes` CLI.
 *
 * Authentication:
 *   Set RAGNAMOK_BRIDGE_TOKEN in your environment (required by default).
 *   Pass --insecure-no-auth explicitly only for isolated local debugging.
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { timingSafeEqual } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.RAGNAMOK_BRIDGE_PORT ?? 4177);
const HOST = '127.0.0.1';
const BRIDGE_TOKEN = (process.env.RAGNAMOK_BRIDGE_TOKEN ?? '').trim();
const ALLOW_NO_AUTH = process.argv.includes('--insecure-no-auth');
const MAX_BODY_BYTES = 200_000;
const TIMEOUT_MS = Number(process.env.RAGNAMOK_BRIDGE_TIMEOUT_MS ?? 90_000);
const PROJECT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_ORIGINS = new Set([
  'http://localhost:8088',
  'http://127.0.0.1:8088',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

if (!BRIDGE_TOKEN && !ALLOW_NO_AUTH) {
  process.stderr.write(
    'Refusing to start: RAGNAMOK_BRIDGE_TOKEN is not set. Export a strong token or pass --insecure-no-auth explicitly.\n',
  );
  process.exit(1);
}

let busy = false;

function isAuthorized(req) {
  if (ALLOW_NO_AUTH && !BRIDGE_TOKEN) {
    return true;
  }
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ')) {
    return false;
  }
  const provided = Buffer.from(header.slice(7).trim(), 'utf8');
  const expected = Buffer.from(BRIDGE_TOKEN, 'utf8');
  if (provided.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(provided, expected);
}

function setCors(req, res) {
  const origin = req.headers.origin ?? '';
  if (ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendJson(res, status, data) {
  if (res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function runAgent(agent, fullPrompt) {
  return new Promise((resolveRun) => {
    const cmd = agent === 'hermes' ? 'hermes' : 'agy';
    const args =
      agent === 'hermes'
        ? ['-z', fullPrompt, '--in', PROJECT_DIR]
        : ['--print', fullPrompt, '--add-dir', PROJECT_DIR];

    const MAX_LOG_BYTES = 512_000;
    let stdout = '';
    let stderr = '';
    let settled = false;
    const child = spawn(cmd, args, { cwd: PROJECT_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGTERM');
      resolveRun({ ok: false, agent: cmd, exitCode: -1, stdout: stdout.trim(), stderr: `Timed out after ${TIMEOUT_MS}ms` });
    }, TIMEOUT_MS);

    child.stdout.on('data', (chunk) => {
      if (Buffer.byteLength(stdout, 'utf8') < MAX_LOG_BYTES) {
        stdout += chunk.toString();
      }
    });
    child.stderr.on('data', (chunk) => {
      if (Buffer.byteLength(stderr, 'utf8') < MAX_LOG_BYTES) {
        stderr += chunk.toString();
      }
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolveRun({ ok: false, agent: cmd, exitCode: -1, stdout, stderr: err.message });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolveRun({ ok: code === 0, agent: cmd, exitCode: code ?? -1, stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

const server = createServer((req, res) => {
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    sendJson(res, 403, { ok: false, error: 'Origin not allowed.' });
    return;
  }

  setCors(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { ok: true, agents: ['agy', 'hermes'], busy });
    return;
  }

  if (req.method === 'POST' && req.url === '/prompt') {
    if (!isAuthorized(req)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized.' });
      return;
    }
    if (busy) {
      sendJson(res, 429, { ok: false, error: 'Agent bridge is busy processing another prompt.' });
      return;
    }

    busy = true;
    let released = false;
    const release = () => {
      if (!released) {
        released = true;
        busy = false;
      }
    };

    const chunks = [];
    let totalBytes = 0;
    let tooLarge = false;

    req.on('error', () => {
      release();
    });
    res.on('close', () => {
      if (!res.writableEnded) {
        release();
      }
    });
    req.on('data', (chunk) => {
      if (tooLarge) {
        return;
      }
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        sendJson(res, 413, { ok: false, error: `Request body exceeds ${MAX_BODY_BYTES} bytes.` });
        release();
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', async () => {
      if (tooLarge) {
        return;
      }
      try {
        let payload;
        try {
          payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        } catch {
          sendJson(res, 400, { ok: false, error: 'Invalid JSON body.' });
          return;
        }

        const prompt = typeof payload.prompt === 'string' ? payload.prompt.trim() : '';
        const context = typeof payload.context === 'string' ? payload.context.trim() : '';
        const agent = payload.agent === 'hermes' ? 'hermes' : 'agy';
        if (!prompt) {
          sendJson(res, 400, { ok: false, error: 'Prompt cannot be empty.' });
          return;
        }

        const fullPrompt = [
          'You are editing a Ragnamok Builder WordPress page via MCP or wp-cli in the current project.',
          'Target element context:',
          context,
          '',
          'Instruction:',
          prompt,
          '',
          'Apply only the requested change and keep existing structure clean.',
        ].join('\n');

        const result = await runAgent(agent, fullPrompt);
        sendJson(res, result.ok ? 200 : 500, result);
      } finally {
        release();
      }
    });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Not found.' });
});

server.listen(PORT, HOST, () => {
  process.stdout.write(`Ragnamok Agent Bridge listening on http://${HOST}:${PORT}\n`);
});
