import { describe, expect, it, vi, afterEach } from 'vitest';
import { RagnamoxApiClient } from '@shared/apiClient';

describe('RagnamoxApiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends WP nonce header and parses JSON on GET', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );

    const client = new RagnamoxApiClient({
      restUrl: 'https://example.com/wp-json/ragnamox/v1/',
      nonce: 'abc123',
    });

    const data = await client.get<{ ok: boolean }>('/settings');
    expect(data).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://example.com/wp-json/ragnamox/v1/settings',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ 'X-WP-Nonce': 'abc123' }),
      }),
    );
  });

  it('throws on non-ok HTTP status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('Forbidden', { status: 403 }));
    const client = new RagnamoxApiClient({ restUrl: 'https://example.com/wp-json/ragnamox/v1', nonce: 'bad' });

    await expect(client.get('/settings')).rejects.toThrow('HTTP 403');
  });
});
