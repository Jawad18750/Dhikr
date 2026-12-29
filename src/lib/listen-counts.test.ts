import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const OLD_ZONE = 'old-zone';

type Rows = { count: number; dimensions: Record<string, string> }[];

/** Cloudflare, answering per zone; `null` is an answer without figures. */
function cloudflare(answers: { old: Rows | null; fresh: Rows | null }) {
  const asked: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { body: string }) => {
      const { query } = JSON.parse(init.body) as { query: string };
      asked.push(query);
      const old = query.includes(`zoneTag: "${OLD_ZONE}"`);
      expect(query).toContain(old ? '"quran-audio.abdeljawad.com"' : '"audio.dhikr.ly"');
      const rows = old ? answers.old : answers.fresh;
      return {
        ok: true,
        json: async () =>
          rows
            ? { data: { viewer: { zones: [{ httpRequestsAdaptiveGroups: rows }] } } }
            : { data: null, errors: [{ message: 'no' }] },
      };
    })
  );
  return asked;
}

const heard = (path: string, count: number) => ({ count, dimensions: { clientRequestPath: path } });
const from = (code: string, count: number) => ({ count, dimensions: { clientCountryName: code } });

describe('listen counts', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('CF_ANALYTICS_TOKEN', 'test');
    vi.stubEnv('CF_ANALYTICS_ZONE', OLD_ZONE);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('adds the old and the new audio address together', async () => {
    const asked = cloudflare({
      old: [heard('/audio/a_b/001.mp3', 10), heard('/audio/a_b/002.mp3', 5), heard('/audio/a_b/x.json', 99)],
      fresh: [heard('/audio/a_b/001.mp3', 3), heard('/audio/only_new/114.mp3', 7)],
    });
    const { listenCount } = await import('./listen-counts');
    expect(await listenCount('a_b')).toBe(18);
    expect(await listenCount('only_new')).toBe(7);
    expect(await listenCount('nobody')).toBeNull();
    expect(asked).toHaveLength(2);
  });

  it('gives no count rather than half of one', async () => {
    cloudflare({ old: [heard('/audio/a_b/001.mp3', 10)], fresh: null });
    const { listenCount } = await import('./listen-counts');
    expect(await listenCount('a_b')).toBeNull();
  });

  it('keeps the last whole count when one address stops answering', async () => {
    vi.useFakeTimers();
    cloudflare({ old: [heard('/audio/a_b/001.mp3', 10)], fresh: [heard('/audio/a_b/001.mp3', 1)] });
    const { listenCount } = await import('./listen-counts');
    expect(await listenCount('a_b')).toBe(11);
    vi.advanceTimersByTime(7 * 3600_000);
    cloudflare({ old: [heard('/audio/a_b/001.mp3', 10)], fresh: null });
    expect(await listenCount('a_b')).toBe(11);
  });

  it('ranks countries by both addresses together, real countries only', async () => {
    cloudflare({
      old: [from('XX', 500), from('LY', 50), from('EG', 40), from('T1', 30)],
      fresh: [from('EG', 20), from('TN', 5)],
    });
    const { listenCountries } = await import('./listen-counts');
    expect(await listenCountries('a_b', 2)).toEqual(['EG', 'LY']);
  });

  it('asks nothing for a name that is not a slug', async () => {
    const asked = cloudflare({ old: [], fresh: [] });
    const { listenCountries } = await import('./listen-counts');
    expect(await listenCountries('a"b')).toEqual([]);
    expect(asked).toHaveLength(0);
  });
});
