import {
  Bookmark,
  ExternalHyperlink,
  HeadingLevel,
  Paragraph,
  type Table,
  TableRow,
} from 'docx';

import type { Attraction } from '@/types';

import { attractionBookmarkId } from './bookmarks';
import {
  COLORS,
  SCHEDULE_IMAGE_WIDTH_PX,
  SECTION_LABEL_BORDER,
  TIME_COLUMN_WIDTH,
  TIME_CONTENT_WIDTH,
} from './constants';
import { paddedCell, textRun } from './docxPrimitives';
import { makeImageParagraphs } from './imageHelpers';
import { parseMarkdownContent } from './markdownToDocx';
import { formatTimeRange } from './timeRange';

/** Hyperlink rendered with Word's built-in "Hyperlink" character style. */
function link(url: string, label: string): ExternalHyperlink {
  return new ExternalHyperlink({
    link: url,
    children: [textRun(label, { style: 'Hyperlink', size: 20, bold: false })],
  });
}

/** The bookmarked name, followed by the map link when there is one. */
function nameParagraph(attraction: Attraction, hasDetails: boolean): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: hasDetails,
    children: [
      new Bookmark({
        id: attractionBookmarkId(attraction.id),
        children: [textRun(attraction.name)],
      }),
      ...(attraction.googleMapUrl
        ? [
            textRun('  ·  ', { size: 20, bold: false }),
            link(attraction.googleMapUrl, 'Google Maps'),
          ]
        : []),
    ],
  });
}

/** Ruled, coloured label introducing a block such as 「附近景點」. */
function labelParagraph(label: string): Paragraph {
  return new Paragraph({
    children: [textRun(label, { bold: true, color: COLORS.primary })],
    border: { bottom: SECTION_LABEL_BORDER },
    keepNext: true,
    spacing: { before: 200, after: 80 },
  });
}

/** Notes, images, nearby attractions and reference websites, when present. */
async function makeDetails(
  attraction: Attraction,
): Promise<(Paragraph | Table)[]> {
  const details: (Paragraph | Table)[] = [];

  if (attraction.notes?.trim()) {
    details.push(...parseMarkdownContent(attraction.notes));
  }

  for (const img of attraction.images ?? []) {
    details.push(...(await makeImageParagraphs(img, SCHEDULE_IMAGE_WIDTH_PX)));
  }

  if (attraction.nearbyAttractions?.trim()) {
    details.push(
      labelParagraph('附近景點'),
      ...parseMarkdownContent(attraction.nearbyAttractions),
    );
  }

  const websites = attraction.referenceWebsites ?? [];
  if (websites.length > 0) {
    details.push(
      labelParagraph('參考網站'),
      ...websites.map(
        site =>
          new Paragraph({
            children: [link(site.url, site.title || site.url)],
          }),
      ),
    );
  }

  return details;
}

/**
 * Renders one attraction as a schedule row: its hours, then its name, map link
 * and details. A row without details stays on one page.
 *
 * @param attraction - The attraction to render.
 */
export async function makeAttractionRow(
  attraction: Attraction,
): Promise<TableRow> {
  const details = await makeDetails(attraction);
  const timeRange = formatTimeRange(attraction);

  return new TableRow({
    cantSplit: details.length === 0,
    children: [
      paddedCell({
        width: TIME_COLUMN_WIDTH,
        children: [
          new Paragraph({
            children: timeRange ? [textRun(timeRange, { size: 20 })] : [],
          }),
        ],
      }),
      paddedCell({
        width: TIME_CONTENT_WIDTH,
        children: [nameParagraph(attraction, details.length > 0), ...details],
      }),
    ],
  });
}
