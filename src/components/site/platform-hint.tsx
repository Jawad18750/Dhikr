'use client';

import { useEffect } from 'react';

import type { Platform } from '@/lib/family-apps';

/** The visitor's device, from the browser's own description of itself. */
export const platformFrom = (userAgent: string, touchPoints = 0): Platform | null => {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  // An iPad on iPadOS 13+ says it is a Mac; only its touch screen tells them apart.
  if (/Macintosh|Mac OS X/i.test(userAgent)) return touchPoints > 1 ? 'ios' : 'mac';
  if (/Windows/i.test(userAgent)) return 'windows';
  return null;
};

/**
 * Marks the page with the visitor's device (`data-platform` on <html>) so the store
 * buttons can bring that device's store forward with CSS alone. Every link is already in
 * the server's HTML; this only changes which one stands out.
 */
export function PlatformHint() {
  useEffect(() => {
    const platform = platformFrom(navigator.userAgent, navigator.maxTouchPoints);
    if (!platform) return;
    const root = document.documentElement;
    root.dataset.platform = platform;
    return () => {
      delete root.dataset.platform;
    };
  }, []);
  return null;
}
