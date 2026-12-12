import { FIELD_LIMITS, isSingleGrapheme } from '@tripdeck/shared';

/**
 * Validates a category typed by the user, mirroring the server.
 *
 * @param name - Raw name input.
 * @param emoji - Raw emoji input.
 * @param otherNames - Names of the other categories.
 * @returns A user-facing error, or null when the category can be saved.
 */
export function validateCategoryForm(
  name: string,
  emoji: string,
  otherNames: readonly string[],
): string | null {
  const trimmedName = name.trim();
  const trimmedEmoji = emoji.trim();
  if (trimmedName === '') {
    return '請輸入分類名稱';
  }
  if ([...trimmedName].length > FIELD_LIMITS.categoryName) {
    return `分類名稱最多 ${FIELD_LIMITS.categoryName} 個字`;
  }
  if (otherNames.includes(trimmedName)) {
    return '已有同名的分類';
  }
  if (!isSingleGrapheme(trimmedEmoji)) {
    return '請輸入一個 emoji 作為圖示';
  }
  return null;
}
