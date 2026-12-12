import { describe, expect, it, vi } from 'vitest';

import {
  BULLET_NUMBERING,
  BULLET_REFERENCE,
  MAX_BULLET_LEVEL,
} from './bulletNumbering';

vi.mock('docx');

describe('BULLET_NUMBERING', () => {
  it('defines every level under the bullet reference', () => {
    expect(BULLET_NUMBERING.reference).toBe(BULLET_REFERENCE);
    expect(BULLET_NUMBERING.levels).toHaveLength(MAX_BULLET_LEVEL + 1);
  });

  it.each([
    { level: 0, text: '•', left: 360 },
    { level: 1, text: '◦', left: 720 },
    { level: 2, text: '▪', left: 1080 },
    { level: 3, text: '•', left: 1440 },
  ])('marks level $level with $text', ({ level, text, left }) => {
    expect(BULLET_NUMBERING.levels[level]).toMatchObject({
      level,
      format: 'bullet',
      text,
      style: { paragraph: { indent: { left, hanging: 240 } } },
    });
  });
});
