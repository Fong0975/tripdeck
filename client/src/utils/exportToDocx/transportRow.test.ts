import { beforeEach, describe, expect, it, vi } from 'vitest';

import { textRuns, type MockNode } from '@/test-utils/docx';
import { makeConnection, makeImage } from '@/test-utils/fixtures';

import { TRANSPORT_IMAGE_WIDTH_PX } from './constants';
import { makeImageParagraphs } from './imageHelpers';
import { parseMarkdownContent } from './markdownToDocx';
import { makeTransportRow } from './transportRow';

vi.mock('docx');
vi.mock('./imageHelpers', () => ({ makeImageParagraphs: vi.fn() }));
vi.mock('./markdownToDocx', () => ({ parseMarkdownContent: vi.fn() }));

beforeEach(() => {
  vi.mocked(makeImageParagraphs).mockResolvedValue([]);
  vi.mocked(parseMarkdownContent).mockReturnValue([]);
});

describe('makeTransportRow', () => {
  it.each([
    { transportMode: 'walk', duration: null, expected: '↓ 步行' },
    {
      transportMode: 'walk',
      duration: '90',
      expected: '↓ 步行 · 1 小時 30 分鐘',
    },
    {
      transportMode: 'flight',
      duration: '約三小時',
      expected: '↓ 飛機 · 約三小時',
    },
    { transportMode: null, duration: null, expected: '↓ 其他' },
  ] as const)(
    'summarizes the connection as $expected',
    async ({ transportMode, duration, expected }) => {
      await makeTransportRow(makeConnection({ transportMode, duration }));

      expect(textRuns()).toEqual([expected]);
    },
  );

  it('adds the parsed route and one paragraph per notes line', async () => {
    vi.mocked(parseMarkdownContent).mockReturnValue([
      { type: 'Paragraph' } as never,
    ]);

    await makeTransportRow(
      makeConnection({ route: '[JR](https://demo.com)', notes: '月台\n刷卡' }),
    );

    expect(parseMarkdownContent).toHaveBeenCalledWith('[JR](https://demo.com)');
    expect(textRuns()).toEqual(['↓ 步行', '月台', '刷卡']);
  });

  it.each([
    { description: 'without images', images: [], cantSplit: true },
    { description: 'with images', images: [makeImage()], cantSplit: false },
  ])('sets cantSplit $description', async ({ images, cantSplit }) => {
    const row = await makeTransportRow(makeConnection({ images }));

    expect((row as unknown as MockNode).options.cantSplit).toBe(cantSplit);
    expect(vi.mocked(makeImageParagraphs).mock.calls).toEqual(
      images.map(img => [img, TRANSPORT_IMAGE_WIDTH_PX]),
    );
  });
});
