import { format, parseISO } from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { HeadingLevel, Paragraph } from 'docx';

import type { Trip, UploadedImage } from '@/types';
import { imageId, resolveCover } from '@/utils/tripCover';

import { textRun } from './docxPrimitives';
import { makeImageParagraphs } from './imageHelpers';

// ---------------------------------------------------------------------------
// Cover page  ─  title, destination, date range, description, then the images
// with the trip's cover first.
// ---------------------------------------------------------------------------

/** Puts the cover image first, keeping the others in their original order. */
function orderCoverFirst(trip: Trip): UploadedImage[] {
  const images = trip.images ?? [];
  const cover = resolveCover(images, trip.cover, imageId);
  return cover ? [cover, ...images.filter(img => img !== cover)] : images;
}

function labelledParagraph(label: string, value: string): Paragraph {
  return new Paragraph({
    children: [textRun(label, { bold: true }), textRun(value)],
    spacing: { before: 40, after: 40 },
  });
}

function formatDate(date: string): string {
  return format(parseISO(date), 'yyyy/MM/dd', { locale: zhTW });
}

export async function makeHeaderSection(
  trip: Trip,
  totalDays: number,
): Promise<Paragraph[]> {
  const paragraphs: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [textRun(trip.title)],
      spacing: { after: 240 },
    }),
  ];

  if (trip.destination) {
    paragraphs.push(labelledParagraph('地點：', trip.destination));
  }

  paragraphs.push(
    labelledParagraph(
      '日期：',
      `${formatDate(trip.startDate)} - ${formatDate(trip.endDate)} ( ${totalDays} 天 )`,
    ),
  );

  if (trip.description?.trim()) {
    paragraphs.push(
      new Paragraph({
        children: [textRun(trip.description)],
        spacing: { before: 200, after: 40 },
      }),
    );
  }

  const images = orderCoverFirst(trip);
  if (images.length > 0) {
    paragraphs.push(
      new Paragraph({ children: [], spacing: { before: 0, after: 80 } }),
    );
    for (const img of images) {
      paragraphs.push(...(await makeImageParagraphs(img)));
    }
  }

  return paragraphs;
}
