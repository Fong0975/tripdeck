import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { imageUrl } from '@/api/images';
import { textRun } from '@/test-utils/docx';
import { makeImage } from '@/test-utils/fixtures';

import { CONTENT_WIDTH_PX, HALF_WIDTH_PX } from './constants';
import { makeImageParagraphs } from './imageHelpers';

vi.mock('docx');

function makeResponse(
  ok: boolean,
  buffer: ArrayBuffer,
  contentType: string | null,
): Response {
  return {
    ok,
    arrayBuffer: () => Promise.resolve(buffer),
    headers: { get: () => contentType },
  } as unknown as Response;
}

function errorParagraph(title?: string) {
  return {
    type: 'Paragraph',
    options: {
      children: [
        textRun(`[圖片無法載入${title ? `: ${title}` : ''}]`, {
          color: 'AA0000',
        }),
      ],
    },
  };
}

// jsdom's `Image` never fires `onload`/`onerror` on its own, so it's replaced
// with a fake whose `src` setter synchronously resolves or rejects based on
// the natural size / error flag configured on the class before each test.
class FakeImage {
  static naturalWidth = 800;
  static naturalHeight = 600;
  static shouldError = false;

  onload: (() => void) | null = null;
  onerror: ((err: unknown) => void) | null = null;
  naturalWidth = 0;
  naturalHeight = 0;

  set src(_value: string) {
    if (FakeImage.shouldError) {
      this.onerror?.(new Error('decode failed'));
      return;
    }
    this.naturalWidth = FakeImage.naturalWidth;
    this.naturalHeight = FakeImage.naturalHeight;
    this.onload?.();
  }
}

/**
 * Stubs the canvas used to re-encode WebP images as PNG.
 *
 * @param context - The 2D context `getContext` returns (`null` = unavailable).
 * @param pngBytes - The encoded PNG bytes, or `null` to make `toBlob` fail.
 */
function stubCanvas(
  context: Pick<CanvasRenderingContext2D, 'drawImage'> | null,
  pngBytes: ArrayBuffer | null,
) {
  const blob = pngBytes
    ? ({ arrayBuffer: () => Promise.resolve(pngBytes) } as Blob)
    : null;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as CanvasRenderingContext2D | null,
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback =>
    callback(blob),
  );
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.stubGlobal('Image', FakeImage);
  FakeImage.naturalWidth = 800;
  FakeImage.naturalHeight = 600;
  FakeImage.shouldError = false;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('makeImageParagraphs', () => {
  it.each([
    {
      description: 'content-type sniffed as png',
      contentType: 'image/png',
      filename: 'photo.bin',
      expectedType: 'png',
    },
    {
      description: 'content-type missing, sniffed from the .png extension',
      contentType: null,
      filename: 'photo.png',
      expectedType: 'png',
    },
    {
      description: 'content-type generic, sniffed from the .gif extension',
      contentType: 'application/octet-stream',
      filename: 'photo.gif',
      expectedType: 'gif',
    },
    {
      description: 'content-type missing, sniffed from the .bmp extension',
      contentType: null,
      filename: 'photo.bmp',
      expectedType: 'bmp',
    },
    {
      description: 'no content-type or recognized extension defaults to jpg',
      contentType: null,
      filename: 'photo',
      expectedType: 'jpg',
    },
  ])(
    'renders an ImageRun with the sniffed type when $description',
    async ({ contentType, filename, expectedType }) => {
      vi.mocked(fetch).mockResolvedValue(
        makeResponse(true, new ArrayBuffer(4), contentType),
      );

      const result = await makeImageParagraphs(makeImage({ filename }));

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        type: 'Paragraph',
        options: {
          children: [{ type: 'ImageRun', options: { type: expectedType } }],
        },
      });
    },
  );

  it.each([
    {
      description: 'content-type is image/webp',
      contentType: 'image/webp',
      filename: 'photo.bin',
    },
    {
      description: 'content-type missing, sniffed from the .webp extension',
      contentType: null,
      filename: 'photo.webp',
    },
  ])(
    'converts webp to an embedded png when $description',
    async ({ contentType, filename }) => {
      const pngBuffer = new ArrayBuffer(8);
      const drawImage = vi.fn();
      stubCanvas({ drawImage }, pngBuffer);
      vi.mocked(fetch).mockResolvedValue(
        makeResponse(true, new ArrayBuffer(4), contentType),
      );

      const result = await makeImageParagraphs(makeImage({ filename }));

      expect(drawImage).toHaveBeenCalledTimes(1);
      expect(result[0]).toMatchObject({
        options: {
          children: [
            { type: 'ImageRun', options: { type: 'png', data: pngBuffer } },
          ],
        },
      });
    },
  );

  it.each([
    {
      description: 'the canvas has no 2D context',
      context: null,
    },
    {
      description: 'the canvas fails to encode a PNG',
      context: { drawImage: vi.fn() },
    },
  ])(
    'falls back to an error paragraph when webp conversion fails: $description',
    async ({ context }) => {
      stubCanvas(context, null);
      vi.mocked(fetch).mockResolvedValue(
        makeResponse(true, new ArrayBuffer(4), 'image/webp'),
      );

      const result = await makeImageParagraphs(makeImage());

      expect(result).toEqual([errorParagraph()]);
    },
  );

  it('fetches the image from the uploads path', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse(true, new ArrayBuffer(4), 'image/jpeg'),
    );

    await makeImageParagraphs(makeImage({ filename: 'x.jpg' }));

    expect(fetch).toHaveBeenCalledWith(
      `${window.location.origin}${imageUrl('x.jpg')}`,
    );
  });

  it('returns an empty array for svg images (unsupported by docx)', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse(true, new ArrayBuffer(4), 'image/svg+xml'),
    );

    const result = await makeImageParagraphs(
      makeImage({ filename: 'icon.svg' }),
    );

    expect(result).toEqual([]);
  });

  it.each([
    {
      description: 'a natural size below HALF_WIDTH_PX clamps up',
      naturalWidth: 100,
      naturalHeight: 50,
      expectedWidth: HALF_WIDTH_PX,
      expectedHeight: Math.round((HALF_WIDTH_PX / 100) * 50),
    },
    {
      description: 'a natural size between the bounds is kept as-is',
      naturalWidth: 400,
      naturalHeight: 200,
      expectedWidth: 400,
      expectedHeight: 200,
    },
    {
      description: 'a natural size above CONTENT_WIDTH_PX clamps down',
      naturalWidth: 1200,
      naturalHeight: 600,
      expectedWidth: CONTENT_WIDTH_PX,
      expectedHeight: Math.round((CONTENT_WIDTH_PX / 1200) * 600),
    },
  ])(
    'computes clamped dimensions when $description',
    async ({ naturalWidth, naturalHeight, expectedWidth, expectedHeight }) => {
      FakeImage.naturalWidth = naturalWidth;
      FakeImage.naturalHeight = naturalHeight;
      vi.mocked(fetch).mockResolvedValue(
        makeResponse(true, new ArrayBuffer(4), 'image/jpeg'),
      );

      const result = await makeImageParagraphs(makeImage());

      expect(result[0]).toMatchObject({
        options: {
          children: [
            {
              options: {
                transformation: {
                  width: expectedWidth,
                  height: expectedHeight,
                },
              },
            },
          ],
        },
      });
    },
  );

  it.each([
    { maxWidth: 452, expectedWidth: 452 },
    { maxWidth: 200, expectedWidth: 200 },
  ])(
    'limits the picture to a maxWidth of $maxWidth',
    async ({ maxWidth, expectedWidth }) => {
      vi.mocked(fetch).mockResolvedValue(
        makeResponse(true, new ArrayBuffer(4), 'image/jpeg'),
      );

      const result = await makeImageParagraphs(makeImage(), maxWidth);

      expect(result[0]).toMatchObject({
        options: {
          children: [{ options: { transformation: { width: expectedWidth } } }],
        },
      });
    },
  );

  it.each([
    { description: 'a title is present', title: '夕陽', expectCaption: true },
    { description: 'no title is present', title: '', expectCaption: false },
  ])(
    'appends a caption paragraph only when $description',
    async ({ title, expectCaption }) => {
      vi.mocked(fetch).mockResolvedValue(
        makeResponse(true, new ArrayBuffer(4), 'image/jpeg'),
      );

      const result = await makeImageParagraphs(makeImage({ title }));

      expect(result).toHaveLength(expectCaption ? 2 : 1);
      if (expectCaption) {
        expect(result[1]).toEqual({
          type: 'Paragraph',
          options: {
            children: [
              textRun(title, { italics: true, color: '777777', size: 18 }),
            ],
            spacing: { before: 0, after: 60 },
          },
        });
      }
    },
  );

  it.each([
    { description: 'with a title', title: '夕陽' },
    { description: 'without a title', title: '' },
  ])(
    'falls back to an error paragraph when the fetch fails, $description',
    async ({ title }) => {
      vi.mocked(fetch).mockResolvedValue(
        makeResponse(false, new ArrayBuffer(0), null),
      );

      const result = await makeImageParagraphs(makeImage({ title }));

      expect(result).toEqual([errorParagraph(title || undefined)]);
    },
  );

  it('falls back to an error paragraph when the Image onerror fires', async () => {
    FakeImage.shouldError = true;
    vi.mocked(fetch).mockResolvedValue(
      makeResponse(true, new ArrayBuffer(4), 'image/jpeg'),
    );

    const result = await makeImageParagraphs(makeImage());

    expect(result).toEqual([errorParagraph()]);
  });
});
