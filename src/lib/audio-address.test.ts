import { describe, expect, it, vi } from 'vitest';

import { DhikrAdapter } from '@/services/reciters/dhikr.adapter';

import { movedAudio, savedAddresses, savedCopy } from './audio-address';
import { toCatalogue } from './dhikr-catalogue';

const OLD = 'https://quran-audio.abdeljawad.com';
const NEW = 'https://audio.dhikr.ly';

/** The catalogue as the server keeps it: installed apps read it, so it names the old address. */
const catalogue = {
  reciters: [
    {
      id: 900001,
      name: 'قارئ',
      moshaf: [
        {
          id: 1,
          name: 'قالون عن نافع - مرتل',
          server: `${OLD}/audio/a_b/`,
          slug: 'a_b',
          surah_total: 2,
          surah_list: '1,114',
        },
      ],
    },
    {
      id: 900002,
      name: 'قارئ من موقع آخر',
      moshaf: [
        {
          id: 2,
          name: 'حفص عن عاصم - مرتل',
          server: 'https://cdn.mp3quran.net/audio/x/r1/',
          slug: 'x_y',
          surah_total: 1,
          surah_list: '1',
        },
      ],
    },
  ],
  portraits: { a_b: `${OLD}/images/a_b.jpg?v=1`, x_y: null },
};

describe('our audio address', () => {
  it('turns the old address into the new one and leaves the rest alone', () => {
    expect(movedAudio(`${OLD}/audio/a_b/001.mp3`)).toBe(`${NEW}/audio/a_b/001.mp3`);
    expect(movedAudio(`${NEW}/audio/a_b/001.mp3`)).toBe(`${NEW}/audio/a_b/001.mp3`);
    expect(movedAudio('https://cdn.mp3quran.net/audio/001.mp3')).toBe('https://cdn.mp3quran.net/audio/001.mp3');
    expect(movedAudio(`${OLD}.example.com/audio/001.mp3`)).toBe(`${OLD}.example.com/audio/001.mp3`);
    expect(movedAudio(null)).toBeNull();
  });

  it('looks for a saved copy under both addresses, whichever it is asked by', () => {
    const both = [`${NEW}/audio/a_b/001.mp3`, `${OLD}/audio/a_b/001.mp3`];
    expect(savedAddresses(both[0])).toEqual(both);
    expect(savedAddresses(both[1])).toEqual(both);
    expect(savedAddresses('https://cdn.mp3quran.net/001.mp3')).toEqual(['https://cdn.mp3quran.net/001.mp3']);
  });

  it('finds the copy saved at the old address, and prefers one at the new', async () => {
    const files = new Map([[`${OLD}/audio/a_b/001.mp3`, new Response('old')]]);
    const cache = { match: async (url: unknown) => files.get(String(url))?.clone() };
    const read = async (url: string) => (await savedCopy(cache, url))?.text();
    expect(await read(`${NEW}/audio/a_b/001.mp3`)).toBe('old');
    files.set(`${NEW}/audio/a_b/001.mp3`, new Response('new'));
    expect(await read(`${NEW}/audio/a_b/001.mp3`)).toBe('new');
    expect(await read(`${NEW}/audio/a_b/002.mp3`)).toBeUndefined();
  });

  it('hands the pages photos at the new address', () => {
    const [ours, theirs] = ['a_b', 'x_y'].map((slug) => toCatalogue(catalogue).find((r) => r.slug === slug));
    expect(ours?.portrait).toBe(`${NEW}/images/a_b.jpg?v=1`);
    expect(theirs?.portrait).toBeNull();
  });

  it('hands the player surahs at the new address, and other sites their own', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(catalogue))));
    const [ours, theirs] = await DhikrAdapter.getReciters('ar');
    expect((await DhikrAdapter.getPlaylist(ours.moshaf)).map((item) => item.link)).toEqual([
      `${NEW}/audio/a_b/001.mp3`,
      `${NEW}/audio/a_b/114.mp3`,
    ]);
    expect((await DhikrAdapter.getPlaylist(theirs.moshaf))[0].link).toBe('https://cdn.mp3quran.net/audio/x/r1/001.mp3');
    // kept on a device from before
    const [first] = await DhikrAdapter.getPlaylist({ ...ours.moshaf, server: `${OLD}/audio/a_b/` });
    expect(first.link).toBe(`${NEW}/audio/a_b/001.mp3`);
    vi.unstubAllGlobals();
  });
});
