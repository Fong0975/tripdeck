import { AlignmentType, type INumberingOptions, LevelFormat } from 'docx';

import { INDENT_STEP } from './constants';

/** Numbering reference of the bulleted lists in the document. */
export const BULLET_REFERENCE = 'tripdeck-bullet';

/** Deepest list level Word supports (0-based). */
export const MAX_BULLET_LEVEL = 8;

const HANGING = 240;
const MARKERS = ['•', '◦', '▪'];

/**
 * Bullet list definition with ordinary-sized markers; docx's built-in bullets
 * use a `●` that renders far larger than a usual bullet point.
 */
export const BULLET_NUMBERING: INumberingOptions['config'][number] = {
  reference: BULLET_REFERENCE,
  levels: Array.from({ length: MAX_BULLET_LEVEL + 1 }, (_, level) => ({
    level,
    format: LevelFormat.BULLET,
    text: MARKERS[level % MARKERS.length],
    alignment: AlignmentType.LEFT,
    style: {
      paragraph: {
        indent: { left: INDENT_STEP * (level + 1), hanging: HANGING },
      },
    },
  })),
};
