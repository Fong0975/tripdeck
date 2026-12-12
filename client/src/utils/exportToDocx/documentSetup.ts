import {
  AlignmentType,
  Document,
  Footer,
  Header,
  PageNumber,
  Paragraph,
  TextRun,
} from 'docx';

import type { Trip } from '@/types';

import { BULLET_NUMBERING } from './bulletNumbering';
import { COLORS, FONT } from './constants';
import type { DocChild } from './daySection';
import { textRun } from './docxPrimitives';

const MARGIN = 1440;
const PAGE_FRAME_SIZE = 18;

/** Body and heading styles; headings feed Word's navigation pane. */
const STYLES = {
  default: {
    document: { run: { font: FONT, size: 24 } },
    title: { run: { font: FONT, bold: true, size: 56, color: COLORS.ink } },
    heading1: { run: { font: FONT, bold: true, size: 32, color: COLORS.ink } },
    heading2: { run: { font: FONT, bold: true, size: 26, color: COLORS.ink } },
  },
};

function makePageHeader(title: string): Header {
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          textRun(title, { color: COLORS.muted, size: PAGE_FRAME_SIZE }),
        ],
      }),
    ],
  });
}

function makePageFooter(): Footer {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            children: [
              '第 ',
              PageNumber.CURRENT,
              ' / ',
              PageNumber.TOTAL_PAGES,
              ' 頁',
            ],
            font: FONT,
            color: COLORS.muted,
            size: PAGE_FRAME_SIZE,
          }),
        ],
      }),
    ],
  });
}

/**
 * Wraps the exported content in an A4 document with heading styles, document
 * properties, and a header and footer on every page but the cover.
 *
 * @param trip - The trip, which names the document and its page header.
 * @param children - The document body, cover first.
 */
export function makeDocument(trip: Trip, children: DocChild[]): Document {
  return new Document({
    title: trip.title,
    creator: 'TripDeck',
    description: `${trip.title} 行程表`,
    styles: STYLES,
    numbering: { config: [BULLET_NUMBERING] },
    sections: [
      {
        properties: {
          // The cover has no header or footer of its own, so it shows neither.
          titlePage: true,
          page: {
            margin: {
              top: MARGIN,
              right: MARGIN,
              bottom: MARGIN,
              left: MARGIN,
            },
          },
        },
        headers: { default: makePageHeader(trip.title) },
        footers: { default: makePageFooter() },
        children,
      },
    ],
  });
}
