import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';

const LINEUP = JSON.stringify({
  schema: 1,
  version: 1,
  published: '2026-12-07T09:00:00Z',
  aliases: { husary: 'husary_qaloon' },
  withdrawn: {
    yousef_alfanadi: {
      reason: 'التسجيل يخلط رواية قالون بغيرها',
      instead: 'husary_qaloon',
    },
  },
  apps: {
    quran: {
      featured: ['husary_qaloon', 'hudhaifi_qaloon'],
      state: { mp3quran_279_291: 'hidden' },
      unlisted: 'available',
      new: [{ id: 'fawzi_albarni', until: '2027-01-31' }],
      defaults: { reciter: 'husary_qaloon', bar: 'husary_qaloon' },
    },
  },
});

const call = (path: string[], headers: Record<string, string> = {}) =>
  GET(
    new Request(`https://dhikr.ly/api/v1/app/${path.join('/')}`, { headers }),
    { params: Promise.resolve({ path }) }
  );

describe('/api/v1/app/{app}/lineup', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn(async (url: string) =>
      url.endsWith('/api/v3/lineup.json')
        ? new Response(LINEUP, { status: 200 })
        : new Response('nope', { status: 404 })
    );
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('passes the panel file through byte for byte, cached like the catalogue', async () => {
    const response = await call(['quran', 'lineup']);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(LINEUP);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://quran-audio.abdeljawad.com/api/v3/lineup.json',
      expect.anything()
    );
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
    );
    expect(response.headers.get('content-type')).toBe(
      'application/json; charset=utf-8'
    );
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('etag')).toMatch(/^"[0-9a-f]{27}"$/);
  });

  it('answers every app name, مُكث included, and none, with the same bytes and tag', async () => {
    const tags = new Set<string | null>();
    for (const path of [
      ['adhan', 'lineup'],
      ['quran', 'lineup'],
      ['masahif', 'lineup'],
      ['mukth', 'lineup'],
      ['someapp', 'lineup'],
      ['lineup'],
    ]) {
      const response = await call(path);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(LINEUP);
      tags.add(response.headers.get('etag'));
    }
    expect(tags.size).toBe(1);
  });

  it('a matching If-None-Match gets a 304 with no body; another tag gets the file', async () => {
    const etag = (await call(['mukth', 'lineup'])).headers.get('etag') ?? '';
    const same = await call(['mukth', 'lineup'], { 'if-none-match': etag });
    expect(same.status).toBe(304);
    expect(await same.text()).toBe('');
    expect(same.headers.get('etag')).toBe(etag);
    expect(same.headers.get('cache-control')).toContain('max-age=300');
    expect(
      (await call(['mukth', 'lineup'], { 'if-none-match': `W/${etag}` })).status
    ).toBe(304);
    expect(
      (await call(['mukth', 'lineup'], { 'if-none-match': '"other", ' + etag }))
        .status
    ).toBe(304);
    expect(
      (await call(['mukth', 'lineup'], { 'if-none-match': '"other"' })).status
    ).toBe(200);
  });

  it('before the first lineup is published: 404, which the apps read as "keep what you have"', async () => {
    fetchMock.mockImplementation(
      async () => new Response('Not Found', { status: 404 })
    );
    const response = await call(['quran', 'lineup']);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'not_found' });
  });

  it('nothing under lineup/ exists', async () => {
    expect((await call(['quran', 'lineup', 'x'])).status).toBe(404);
  });
});

describe('/api/v1/app/{app}/prayer-data', () => {
  // A signed envelope as the panel writes it (the signature is not checked here: the apps do).
  const MANIFEST = `${JSON.stringify({
    manifest: JSON.stringify({
      schema: 1,
      version: 2,
      published: '2026-12-09T10:00:00Z',
      url: 'prayer-data/pack-2.json.br',
      sha256: 'a'.repeat(64),
      size: 12,
    }),
    key: 'k1',
    sig: 'c2ln',
  })}\n`;
  const PLAIN = Buffer.from('{"schema":1,"version":2}', 'utf8');
  const PACKED = brotliCompressSync(PLAIN);
  let fetchMock: ReturnType<typeof vi.fn>;
  let encoded = false;
  beforeEach(() => {
    encoded = false;
    fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/api/v3/prayer/manifest.json'))
        return new Response(MANIFEST, { status: 200 });
      if (url.endsWith('/api/v3/prayer/pack-2.json.br'))
        // An origin that labels the .br as encoded has it unpacked by fetch: the plain bytes arrive.
        return encoded
          ? new Response(PLAIN, {
              status: 200,
              headers: { 'content-encoding': 'br' },
            })
          : new Response(PACKED, {
              status: 200,
              headers: { 'content-type': 'application/octet-stream' },
            });
      return new Response('Not Found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('passes the signed manifest through byte for byte, five minutes, with an ETag and 304', async () => {
    for (const path of [
      ['adhan', 'prayer-data'],
      ['quran', 'prayer-data'],
      ['masahif', 'prayer-data'],
      ['prayer-data'],
    ]) {
      const response = await call(path);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(MANIFEST);
    }
    expect(fetchMock).toHaveBeenCalledWith(
      'https://quran-audio.abdeljawad.com/api/v3/prayer/manifest.json',
      expect.anything()
    );
    const response = await call(['adhan', 'prayer-data']);
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
    );
    const etag = response.headers.get('etag') ?? '';
    expect(
      (await call(['adhan', 'prayer-data'], { 'if-none-match': etag })).status
    ).toBe(304);
  });

  it('serves the pack the manifest names, relative to it, as Brotli bytes, immutable', async () => {
    const url = new URL(
      'prayer-data/pack-2.json.br',
      'https://dhikr.ly/api/v1/app/adhan/prayer-data'
    );
    const path = url.pathname.replace('/api/v1/app/', '').split('/');
    expect(path).toEqual(['adhan', 'prayer-data', 'pack-2.json.br']);
    const response = await call(path);
    expect(response.status).toBe(200);
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.equals(PACKED)).toBe(true);
    expect(response.headers.get('content-type')).toBe(
      'application/octet-stream'
    );
    expect(response.headers.get('content-encoding')).toBeNull();
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=31536000, s-maxage=31536000, immutable'
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'https://quran-audio.abdeljawad.com/api/v3/prayer/pack-2.json.br',
      expect.objectContaining({ headers: { 'Accept-Encoding': 'identity' } })
    );
    const etag = response.headers.get('etag') ?? '';
    expect((await call(path, { 'if-none-match': etag })).status).toBe(304);
  });

  it('packs the bytes again when the origin had them unpacked on the way', async () => {
    encoded = true;
    const response = await call(['quran', 'prayer-data', 'pack-2.json.br']);
    expect(
      brotliDecompressSync(Buffer.from(await response.arrayBuffer())).equals(
        PLAIN
      )
    ).toBe(true);
  });

  it('nothing else under prayer-data/, and no pack before it is published', async () => {
    for (const path of [
      ['adhan', 'prayer-data', 'pack-2.json'],
      ['adhan', 'prayer-data', '../lineup.json'],
      ['adhan', 'prayer-data', 'manifest.json'],
      ['adhan', 'prayer-data', 'pack-x.json.br'],
      ['adhan', 'prayer-data', 'pack-2.json.br', 'x'],
    ]) {
      expect((await call(path)).status).toBe(404);
    }
    expect(
      (await call(['adhan', 'prayer-data', 'pack-9.json.br'])).status
    ).toBe(404);
  });
});
