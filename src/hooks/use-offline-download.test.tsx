import { act, renderHook, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { OfflineDownloadRecord } from '@/services/offline/types';

import { useOfflineDownload } from './use-offline-download';

const OLD = 'https://quran-audio.abdeljawad.com/audio/a_b/001.mp3';
const NEW = 'https://audio.dhikr.ly/audio/a_b/001.mp3';

const written = vi.hoisted(() => new Map<string, OfflineDownloadRecord>());
vi.mock('@/services/offline/database', () => ({
  getAllDownloads: async () => [...written.values()],
  putDownload: async (r: OfflineDownloadRecord) => written.set(r.url, r),
  putDownloads: async (rows: OfflineDownloadRecord[]) => {
    for (const r of rows) written.set(r.url, r);
  },
  deleteDownloads: async (urls: string[]) => {
    for (const url of urls) written.delete(url);
  },
}));

/** The browser's store of saved files, by address. */
const files = new Map<string, Response>();
const cache = {
  keys: async () => [...files.keys()].map((url) => ({ url })),
  match: async (url: string) => files.get(url)?.clone(),
  put: async (url: string, response: Response) => void files.set(url, response),
  delete: async (url: string) => files.delete(url),
};

const record = (url: string): OfflineDownloadRecord => ({
  url,
  bytes: 4,
  downloadedAt: 1,
  backend: 'cache',
  reciterId: 'dhikr.ly-900001',
  moshafId: 'a_b',
  reciterName: 'قارئ',
});

const mount = async () => {
  const store = createStore();
  const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
  const { result } = renderHook(() => useOfflineDownload(), { wrapper });
  await waitFor(() => expect(result.current.cachedUrls.size).toBeGreaterThan(0));
  return result;
};

describe('surahs saved before our audio moved', () => {
  beforeEach(() => {
    files.clear();
    written.clear();
    files.set(OLD, new Response('surah'));
    written.set(OLD, record(OLD));
    vi.stubGlobal('caches', { open: async () => cache });
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('are still saved, and stay untouched on the device', async () => {
    const saved = await mount();
    expect(saved.current.isTrackCached(NEW)).toBe(true);
    expect(saved.current.isAllCached([{ surahId: '1', link: NEW }])).toBe(true);
    expect(saved.current.isReciterDownloaded('dhikr.ly-900001', 'a_b')).toBe(true);
    expect(await saved.current.getCachedMoshafs()).toMatchObject([{ reciterName: 'قارئ', trackCount: 1, links: [NEW] }]);
    expect([...files.keys()]).toEqual([OLD]);
    expect([...written.keys()]).toEqual([OLD]);
  });

  it('are not downloaded a second time', async () => {
    const saved = await mount();
    await act(async () => {
      expect(await saved.current.downloadTrack(NEW)).toBe(true);
      await saved.current.downloadAllTracks([{ surahId: '1', link: NEW }]);
    });
    expect(fetch).not.toHaveBeenCalled();
    expect([...files.keys()]).toEqual([OLD]);
  });

  it('are deleted when asked', async () => {
    const saved = await mount();
    await act(() => saved.current.removeTrack(NEW));
    expect(files.size).toBe(0);
    expect(written.size).toBe(0);
    expect(saved.current.isTrackCached(NEW)).toBe(false);
  });

  it('are deleted from the settings page too', async () => {
    const saved = await mount();
    await act(() => saved.current.removeCachedLinks([NEW]));
    expect(files.size).toBe(0);
    expect(written.size).toBe(0);
  });

  it('keep one steady note when none was written about them', async () => {
    written.clear();
    const saved = await mount();
    const notes = [...written.values()];
    expect(notes).toMatchObject([{ url: NEW }]);
    await act(() => saved.current.refreshCachedUrls());
    expect([...written.values()]).toEqual(notes);
  });
});
