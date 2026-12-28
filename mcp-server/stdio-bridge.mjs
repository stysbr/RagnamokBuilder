#!/usr/bin/env node
/**
 * Ragnamox Builder — Thin STDIO-to-HTTP MCP Bridge (zero external dependencies).
 *
 * Env vars:
 *   RAGNAMOX_MCP_URL   e.g. http://localhost:8088/wp-json/ragnamox/v1/mcp
 *   RAGNAMOX_MCP_TOKEN Internal Bearer token configured in WP Admin -> Ragnamox -> Settings
 */
import { createInterface } from 'node:readline';

const endpoint = process.env.RAGNAMOX_MCP_URL ?? '';
const token = process.env.RAGNAMOX_MCP_TOKEN ?? '';
const REQUEST_TIMEOUT_MS = 30_000;

if (!endpoint) {
  process.stderr.write('Missing RAGNAMOX_MCP_URL environment variable.\n');
  process.exit(1);
}

try {
  const parsedUrl = new URL(endpoint);
  const isLocal = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1' || parsedUrl.hostname === '::1';
  if (parsedUrl.protocol === 'http:' && !isLocal && token) {
    process.stderr.write('Warning: Sending MCP Bearer token over unencrypted HTTP to a non-localhost host.\n');
  }
} catch {
  process.stderr.write(`Invalid RAGNAMOX_MCP_URL: ${endpoint}\n`);
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
let requestQueue = Promise.resolve();

async function handleLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return;

  let payload;
  try {
    payload = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n',
    );
    return;
  }

  const isNotification = payload && typeof payload === 'object' && !('id' in payload && payload.id !== undefined && payload.id !== null);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (res.status === 204 || isNotification) {
      return;
    }

    const text = await res.text();
    if (!res.ok) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: payload.id ?? null,
          error: {
            code: -32000,
            message: `MCP HTTP ${res.status}: ${text.slice(0, 300) || res.statusText}`,
          },
        }) + '\n',
      );
      return;
    }
    if (text.trim() !== '') {
      process.stdout.write(text.trim() + '\n');
    }
  } catch (err) {
    if (isNotification) {
      return;
    }
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: payload.id ?? null,
        error: { code: -32000, message: err instanceof Error ? err.message : 'Upstream MCP error' },
      }) + '\n',
    );
  }
}

// Serialize JSON-RPC requests so responses preserve strict input order.
rl.on('line', (line) => {
  requestQueue = requestQueue.then(() => handleLine(line)).catch((err) => {
    process.stderr.write(`Bridge error: ${err instanceof Error ? err.message : String(err)}\n`);
  });
});
