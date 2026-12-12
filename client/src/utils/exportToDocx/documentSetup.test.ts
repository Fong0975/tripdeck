import { Document, type Paragraph } from 'docx';
import { describe, expect, it, vi } from 'vitest';

import { textRuns } from '@/test-utils/docx';
import { makeTrip } from '@/test-utils/fixtures';

import { BULLET_NUMBERING } from './bulletNumbering';
import { makeDocument } from './documentSetup';

vi.mock('docx');

describe('makeDocument', () => {
  it('sets the document properties and frames every page but the cover', () => {
    const child = { type: 'Paragraph' } as unknown as Paragraph;

    makeDocument(makeTrip({ title: '東京行' }), [child]);

    expect(Document).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '東京行',
        creator: 'TripDeck',
        numbering: { config: [BULLET_NUMBERING] },
        sections: [
          expect.objectContaining({
            properties: expect.objectContaining({ titlePage: true }),
            headers: { default: expect.objectContaining({ type: 'Header' }) },
            footers: { default: expect.objectContaining({ type: 'Footer' }) },
            children: [child],
          }),
        ],
      }),
    );
    expect(textRuns()).toContain('東京行');
  });
});
