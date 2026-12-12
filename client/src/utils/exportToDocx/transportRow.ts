import { Paragraph, type Table, TableRow } from 'docx';

import { getTransportModeMeta } from '@/constants/transportModes';
import type { TravelConnection } from '@/types';
import { formatDurationDisplay } from '@/utils/duration';

import {
  CONTENT_WIDTH_DXA,
  TRANSPORT_IMAGE_WIDTH_PX,
  TRANSPORT_SHADING,
} from './constants';
import { paddedCell, textRun } from './docxPrimitives';
import { makeImageParagraphs } from './imageHelpers';
import { parseMarkdownContent } from './markdownToDocx';

/**
 * Renders a connection as a tinted schedule row spanning both columns: mode and
 * duration, then the route, notes and images. A row without images stays on one
 * page.
 *
 * @param conn - The connection leading to the next row's attraction.
 */
export async function makeTransportRow(
  conn: TravelConnection,
): Promise<TableRow> {
  const summary = [
    getTransportModeMeta(conn.transportMode).label,
    formatDurationDisplay(conn.duration),
  ]
    .filter(Boolean)
    .join(' · ');

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      children: [textRun(`↓ ${summary}`, { bold: true, size: 20 })],
    }),
  ];

  if (conn.route) {
    children.push(...parseMarkdownContent(conn.route));
  }

  if (conn.notes) {
    for (const line of conn.notes.split('\n')) {
      children.push(
        new Paragraph({
          children: line.trim() ? [textRun(line, { size: 20 })] : [],
          spacing: { before: 20, after: 20 },
        }),
      );
    }
  }

  const images = conn.images ?? [];
  for (const img of images) {
    children.push(
      ...(await makeImageParagraphs(img, TRANSPORT_IMAGE_WIDTH_PX)),
    );
  }

  return new TableRow({
    cantSplit: images.length === 0,
    children: [
      paddedCell({
        width: CONTENT_WIDTH_DXA,
        columnSpan: 2,
        shading: TRANSPORT_SHADING,
        children,
      }),
    ],
  });
}
