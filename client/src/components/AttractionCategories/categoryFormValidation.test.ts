import { describe, expect, it } from 'vitest';

import { validateCategoryForm } from './categoryFormValidation';

describe('validateCategoryForm', () => {
  it.each([
    { name: '咖啡', emoji: '☕', expected: null },
    { name: ' 咖啡 ', emoji: ' 👨‍👩‍👧 ', expected: null },
    { name: '  ', emoji: '☕', expected: '請輸入分類名稱' },
    { name: 'a'.repeat(21), emoji: '☕', expected: '分類名稱最多 20 個字' },
    { name: '餐廳', emoji: '☕', expected: '已有同名的分類' },
    { name: '咖啡', emoji: '', expected: '請輸入一個 emoji 作為圖示' },
    { name: '咖啡', emoji: '☕🍰', expected: '請輸入一個 emoji 作為圖示' },
  ])(
    'returns $expected for "$name" with "$emoji"',
    ({ name, emoji, expected }) => {
      expect(validateCategoryForm(name, emoji, ['餐廳'])).toBe(expected);
    },
  );
});
