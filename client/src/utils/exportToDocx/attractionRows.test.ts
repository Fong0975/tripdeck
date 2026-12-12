import { beforeEach, describe, expect, it, vi } from 'vitest';

import { textRun, textRuns, type MockNode } from '@/test-utils/docx';
import { makeAttraction, makeImage } from '@/test-utils/fixtures';
import type { Attraction } from '@/types';

import { makeAttractionRow } from './attractionRows';
import {
  COLORS,
  SCHEDULE_IMAGE_WIDTH_PX,
  SECTION_LABEL_BORDER,
} from './constants';
import { makeImageParagraphs } from './imageHelpers';
import { parseMarkdownContent } from './markdownToDocx';

vi.mock('docx');
vi.mock('./imageHelpers', () => ({ makeImageParagraphs: vi.fn() }));
vi.mock('./markdownToDocx', () => ({ parseMarkdownContent: vi.fn() }));

/** The content cell's blocks: the name paragraph, then the details. */
function content(row: unknown): MockNode[] {
  return (row as MockNode).options.children[1].options.children;
}

beforeEach(() => {
  vi.mocked(makeImageParagraphs).mockResolvedValue([]);
  vi.mocked(parseMarkdownContent).mockReturnValue([]);
});

describe('makeAttractionRow', () => {
  it('renders a bookmarked name and map link on an unsplittable row', async () => {
    const row = await makeAttractionRow(
      makeAttraction({
        id: 7,
        name: '晴空塔',
        startTime: '09:00',
        endTime: '11:00',
        googleMapUrl: 'https://maps.example.com',
      }),
    );

    expect((row as unknown as MockNode).options.cantSplit).toBe(true);
    expect(content(row)).toHaveLength(1);
    expect(content(row)[0].options.children).toMatchObject([
      { type: 'Bookmark', options: { id: 'spot_7' } },
      { type: 'TextRun' },
      {
        type: 'ExternalHyperlink',
        options: { link: 'https://maps.example.com' },
      },
    ]);
    expect(textRuns()).toEqual(
      expect.arrayContaining(['09:00 – 11:00', '晴空塔', 'Google Maps']),
    );
  });

  it.each<{ description: string; overrides: Partial<Attraction> }>([
    { description: 'notes', overrides: { notes: '重點' } },
    { description: 'images', overrides: { images: [makeImage()] } },
    {
      description: 'nearby attractions',
      overrides: { nearbyAttractions: '附近' },
    },
    {
      description: 'reference websites',
      overrides: {
        referenceWebsites: [{ url: 'https://a.example.com', title: '' }],
      },
    },
  ])(
    'lets a row with $description split across pages',
    async ({ overrides }) => {
      vi.mocked(parseMarkdownContent).mockReturnValue([
        { type: 'Paragraph' } as never,
      ]);
      vi.mocked(makeImageParagraphs).mockResolvedValue([
        { type: 'Paragraph' } as never,
      ]);

      const row = await makeAttractionRow(makeAttraction(overrides));

      expect((row as unknown as MockNode).options.cantSplit).toBe(false);
      expect(content(row).length).toBeGreaterThan(1);
    },
  );

  it.each([
    { description: 'blank notes', overrides: { notes: '   ' } },
    { description: 'blank nearby', overrides: { nearbyAttractions: '  ' } },
  ])('adds no details for $description', async ({ overrides }) => {
    const row = await makeAttractionRow(makeAttraction(overrides));

    expect(content(row)).toHaveLength(1);
  });

  it('sets the block labels apart from the body text', async () => {
    const row = await makeAttractionRow(
      makeAttraction({ nearbyAttractions: '附近' }),
    );

    expect(content(row)[1].options).toMatchObject({
      border: { bottom: SECTION_LABEL_BORDER },
      children: [textRun('附近景點', { bold: true, color: COLORS.primary })],
    });
  });

  it('sizes images to the content column', async () => {
    const img = makeImage();

    await makeAttractionRow(makeAttraction({ images: [img] }));

    expect(makeImageParagraphs).toHaveBeenCalledWith(
      img,
      SCHEDULE_IMAGE_WIDTH_PX,
    );
  });
});
