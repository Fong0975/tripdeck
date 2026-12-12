import {
  type CreateAttractionCategoryBody,
  FIELD_LIMITS,
  isSingleGrapheme,
} from '@tripdeck/shared';

import { findTooLongField } from '../../validation/fieldLimits';
import {
  asRecord,
  NAME_REQUIRED_ERROR,
  type Validated,
} from '../checklist/shared/validation';

export const EMOJI_REQUIRED_ERROR = 'emoji must be a single emoji';
export const CATEGORY_EXISTS_ERROR = 'a category with this name exists';

/**
 * Validates the body of a create or update category request; both replace
 * the name and the emoji.
 *
 * @param body - Raw request body.
 * @returns The trimmed fields, or the client-facing error.
 */
export function parseCategoryBody(
  body: unknown,
): Validated<CreateAttractionCategoryBody> {
  const { name, emoji } = asRecord(body);
  if (typeof name !== 'string' || name.trim() === '') {
    return { ok: false, error: NAME_REQUIRED_ERROR };
  }
  const value = {
    name: name.trim(),
    emoji: typeof emoji === 'string' ? emoji.trim() : '',
  };
  if (!isSingleGrapheme(value.emoji)) {
    return { ok: false, error: EMOJI_REQUIRED_ERROR };
  }
  const tooLong = findTooLongField([
    ['name', value.name, FIELD_LIMITS.categoryName],
    ['emoji', value.emoji, FIELD_LIMITS.categoryEmoji],
  ]);
  return tooLong ? { ok: false, error: tooLong } : { ok: true, value };
}
