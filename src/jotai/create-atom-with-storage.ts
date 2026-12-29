'use client';

import { atomWithStorage } from 'jotai/utils';

import { createStorage } from '@/utils/storage/create-storage';

type Options<T> = {
  getOnInit?: boolean;
  /** Reject persisted values whose shape no longer matches the type. */
  validate?: (value: unknown) => value is T;
  /** Bring a kept value up to date as it is read (only with `validate`). */
  revive?: (value: T) => T;
};

export function createAtomWithStorage<T>(
  key: string,
  initialValue: T,
  options?: Options<T>
) {
  return atomWithStorage<T>(
    key,
    initialValue,
    createStorage<T>(options?.validate, options?.revive),
    options?.getOnInit ? { getOnInit: true } : undefined
  );
}
