'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { IoChevronBack, IoChevronForward } from 'react-icons/io5';

import type { Shot } from '@/lib/family-apps';
import { cn } from '@/utils';

const SIZES = {
  // A store screenshot: about 70% of a phone's width, a steady size on wider screens.
  store: {
    item: 'w-[68vw] max-w-[300px] sm:w-[250px] lg:w-[264px]',
    sizes: '(min-width: 1024px) 264px, (min-width: 640px) 250px, 68vw',
    image: 'rounded-[22px] shadow-[0_0_0_1px_var(--border),0_18px_40px_-24px_rgba(0,0,0,0.45)]',
  },
  // A tour screen: drawn on its own clear ground, smaller.
  tour: {
    item: 'w-[42vw] max-w-[200px] sm:w-[176px]',
    sizes: '(min-width: 640px) 176px, 42vw',
    image: '',
  },
};

const arrow =
  'flex h-10 w-10 items-center justify-center rounded-full border border-border text-ink transition-colors hover:border-border-strong disabled:pointer-events-none disabled:opacity-30';

/**
 * A row of pictures that scrolls sideways and snaps to each one: by touch, by the two
 * buttons, or by the arrow keys once the row has focus. The page is right to left, so
 * «التالي» moves leftwards.
 */
export function ShotStrip({
  shots,
  kind,
  label,
  title,
}: {
  shots: Shot[];
  kind: keyof typeof SIZES;
  label: string;
  title?: string;
}) {
  const rowRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const size = SIZES[kind];

  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const travelled = Math.abs(row.scrollLeft);
    const room = row.scrollWidth - row.clientWidth;
    setEdges({ start: travelled <= 2, end: travelled >= room - 2 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  /** One step forward (1) or back (-1): most of a screen's width, never less than one picture. */
  const step = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    const first = row.querySelector('li');
    const one = first ? first.getBoundingClientRect().width : 200;
    const distance = Math.max(one, Math.floor(row.clientWidth * 0.8 / one) * one);
    const rtl = getComputedStyle(row).direction === 'rtl';
    row.scrollBy({ left: direction * distance * (rtl ? -1 : 1), behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        {title ? <h3 className="text-[17px] font-bold text-ink">{title}</h3> : <span />}
        <div className={cn('flex gap-2', edges.start && edges.end && 'invisible')}>
          <button type="button" className={arrow} onClick={() => step(-1)} disabled={edges.start} aria-label="السابق">
            <IoChevronForward className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <button type="button" className={arrow} onClick={() => step(1)} disabled={edges.end} aria-label="التالي">
            <IoChevronBack className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul
        ref={rowRef}
        tabIndex={0}
        aria-label={label}
        onScroll={measure}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
            const leftward = event.key === 'ArrowLeft';
            step(leftward === rtl ? 1 : -1);
          }
        }}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-4 pt-1 outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-gold/60 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {shots.map((shot) => (
          <li key={shot.src} className={cn('shrink-0 snap-start', size.item)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shot.src}
              srcSet={shot.srcSet}
              sizes={size.sizes}
              alt={shot.alt}
              width={shot.width}
              height={shot.height}
              loading="lazy"
              decoding="async"
              className={cn('h-auto w-full', size.image)}
            />
            {kind === 'tour' ? (
              <p className="mt-1 text-center text-[13px] font-medium text-ink-muted">{shot.alt}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
