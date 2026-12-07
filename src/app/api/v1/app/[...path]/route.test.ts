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
