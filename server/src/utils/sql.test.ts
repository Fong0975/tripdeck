import { describe, expect, it } from 'vitest';

import { isDuplicateEntryError, placeholders } from './sql';

describe('placeholders', () => {
  const tests = [
    { name: 'zero', count: 0, expected: '' },
    { name: 'one', count: 1, expected: '?' },
    { name: 'three', count: 3, expected: '?, ?, ?' },
  ];

  it.each(tests)('$name', ({ count, expected }) => {
    expect(placeholders(count)).toBe(expected);
  });
});

describe('isDuplicateEntryError', () => {
  it.each([
    { name: 'a duplicate key error', err: { code: 'ER_DUP_ENTRY' }, is: true },
    { name: 'another database error', err: { code: 'ER_LOCK' }, is: false },
    { name: 'a plain error', err: new Error('boom'), is: false },
    { name: 'null', err: null, is: false },
  ])('returns $is for $name', ({ err, is }) => {
    expect(isDuplicateEntryError(err)).toBe(is);
  });
});
