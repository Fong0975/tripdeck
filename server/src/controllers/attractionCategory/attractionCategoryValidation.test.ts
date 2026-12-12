import { describe, expect, it } from 'vitest';

import { NAME_REQUIRED_ERROR } from '../checklist/shared/validation';

import {
  EMOJI_REQUIRED_ERROR,
  parseCategoryBody,
} from './attractionCategoryValidation';

const valid = (name: string, emoji: string) => ({
  ok: true,
  value: { name, emoji },
});
const invalid = (error: string) => ({ ok: false, error });

describe('parseCategoryBody', () => {
  it.each([
    {
      name: 'trims the fields',
      body: { name: ' 餐廳 ', emoji: ' 🍜 ' },
      expected: valid('餐廳', '🍜'),
    },
    {
      name: 'accepts an emoji of several code points',
      body: { name: '親子', emoji: '👨‍👩‍👧' },
      expected: valid('親子', '👨‍👩‍👧'),
    },
    {
      name: 'rejects a missing body',
      body: undefined,
      expected: invalid(NAME_REQUIRED_ERROR),
    },
    {
      name: 'rejects a blank name',
      body: { name: ' ', emoji: '🍜' },
      expected: invalid(NAME_REQUIRED_ERROR),
    },
    {
      name: 'rejects a missing emoji',
      body: { name: '餐廳' },
      expected: invalid(EMOJI_REQUIRED_ERROR),
    },
    {
      name: 'rejects two emoji',
      body: { name: '餐廳', emoji: '🍜🍣' },
      expected: invalid(EMOJI_REQUIRED_ERROR),
    },
    {
      name: 'rejects a too-long name',
      body: { name: 'n'.repeat(21), emoji: '🍜' },
      expected: invalid('name must be at most 20 characters'),
    },
  ])('$name', ({ body, expected }) => {
    expect(parseCategoryBody(body)).toEqual(expected);
  });
});
