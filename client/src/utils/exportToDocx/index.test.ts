import { Document, Packer, type Paragraph, type Table } from 'docx';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { textRuns } from '@/test-utils/docx';
import {
  makeAttraction,
  makeConnection,
  makeContent,
  makeDay,
  makeTrip,
  makeWeatherSuccess,
} from '@/test-utils/fixtures';
import type { DayLocation } from '@/types';
import { daysFromToday } from '@/utils/date';
import { downloadBlob } from '@/utils/download';
import { withResolvedGeo } from '@/utils/mapsApi/geoCache';
import { fetchDailyWeather, getWeatherEnabled } from '@/utils/weatherApi';

import { makeAttractionTable } from './attractionTable';
import { makeDayHeading } from './dayHeading';
import { makeDayMapSection } from './dayMapSection';
import { makeDayNotesSection } from './dayNotesSection';
import { DEFAULT_EXPORT_OPTIONS, type ExportOptions } from './exportOptions';
import { makeHeaderSection } from './headerSection';
import { makeOverviewSection } from './overviewSection';
import { makeTimelineSection } from './timelineSection';
import { makeTransportTable } from './transportTable';

import { exportToDocx as exportWithOptions } from './index';

/** Runs the export with the default options unless a test overrides them. */
function exportToDocx(
  trip: Parameters<typeof exportWithOptions>[0],
  content: Parameters<typeof exportWithOptions>[1],
  options: ExportOptions = DEFAULT_EXPORT_OPTIONS,
) {
  return exportWithOptions(trip, content, options);
}

vi.mock('docx');

vi.mock('@/utils/date', () => ({ daysFromToday: vi.fn() }));
vi.mock('@/utils/download', () => ({ downloadBlob: vi.fn() }));
vi.mock('@/utils/mapsApi/geoCache', () => ({ withResolvedGeo: vi.fn() }));
vi.mock('@/utils/weatherApi', () => ({
  fetchDailyWeather: vi.fn(),
  getWeatherEnabled: vi.fn(),
}));
vi.mock('./attractionTable', () => ({ makeAttractionTable: vi.fn() }));
// The header section's own content (title/destination/date/description/
// images) is unit-tested in headerSection.test.ts; here it's stubbed to a
// single sentinel paragraph so this file can focus on orchestration —
// building the day sections and packing/downloading the final document.
vi.mock('./headerSection', () => ({ makeHeaderSection: vi.fn() }));
// The timeline picture is unit-tested in timelineSection.test.ts; here it is
// stubbed to a sentinel so only its position in the document is checked.
vi.mock('./timelineSection', () => ({ makeTimelineSection: vi.fn() }));
// A day's map picture is unit-tested in dayMapSection.test.ts; here it is
// stubbed to a sentinel so only its position and options are checked.
vi.mock('./dayMapSection', () => ({ makeDayMapSection: vi.fn() }));
// Likewise, a day's own notes/images content is unit-tested in
// dayNotesSection.test.ts; here it's stubbed to a single sentinel paragraph.
vi.mock('./dayNotesSection', () => ({ makeDayNotesSection: vi.fn() }));
vi.mock('./transportTable', () => ({ makeTransportTable: vi.fn() }));
// Both are unit-tested in their own files; here they are stubbed so only their
// position in the document is checked.
vi.mock('./dayHeading', () => ({ makeDayHeading: vi.fn() }));
vi.mock('./overviewSection', () => ({ makeOverviewSection: vi.fn() }));

const headerSentinel = { type: 'Paragraph', options: { sentinel: 'header' } };
const overviewSentinel = {
  type: 'Paragraph',
  options: { sentinel: 'overview' },
};
const timelineSentinel = {
  type: 'Paragraph',
  options: { sentinel: 'timeline' },
};
const dayMapSentinel = {
  type: 'Paragraph',
  options: { sentinel: 'day-map' },
};
const dayNotesSentinel = {
  type: 'Paragraph',
  options: { sentinel: 'day-notes' },
};

beforeEach(() => {
  vi.mocked(withResolvedGeo).mockImplementation(days => days);
  vi.mocked(Packer.toBlob).mockResolvedValue(new Blob(['docx']));
  vi.mocked(makeHeaderSection).mockResolvedValue([
    headerSentinel as unknown as Paragraph,
  ]);
  vi.mocked(makeOverviewSection).mockReturnValue([
    overviewSentinel as unknown as Paragraph,
  ]);
  vi.mocked(makeTimelineSection).mockResolvedValue([
    timelineSentinel as unknown as Paragraph,
  ]);
  vi.mocked(makeDayMapSection).mockResolvedValue([
    dayMapSentinel as unknown as Paragraph,
  ]);
  vi.mocked(makeDayNotesSection).mockResolvedValue([
    dayNotesSentinel as unknown as Paragraph,
  ]);
  vi.mocked(makeAttractionTable).mockResolvedValue({
    type: 'Table',
    options: {},
  } as unknown as Table);
  vi.mocked(makeDayHeading).mockReturnValue({
    type: 'Paragraph',
    options: {},
  } as unknown as Paragraph);
  vi.mocked(makeTransportTable).mockResolvedValue({
    type: 'Table',
    options: {},
  } as unknown as Table);
  vi.mocked(daysFromToday).mockReturnValue(-1);
  vi.mocked(fetchDailyWeather).mockResolvedValue({ status: 'error' });
  vi.mocked(getWeatherEnabled).mockResolvedValue(true);
});

describe('exportToDocx', () => {
  it('builds the document, packs it, and downloads it under the trip title', async () => {
    await exportToDocx(makeTrip({ title: '東京行' }), makeContent([]));

    expect(Packer.toBlob).toHaveBeenCalledTimes(1);
    expect(downloadBlob).toHaveBeenCalledTimes(1);
    expect(downloadBlob).toHaveBeenCalledWith(expect.anything(), '東京行.docx');
  });

  it('builds the header section with the trip and its total day count', async () => {
    const days = [
      makeDay({ id: 1, day: 1, date: '2026-08-20' }),
      makeDay({ id: 2, day: 2, date: '2026-08-21' }),
    ];
    const aTrip = makeTrip();

    await exportToDocx(aTrip, makeContent(days));

    expect(makeHeaderSection).toHaveBeenCalledWith(aTrip, 2);
  });

  it('places the header section paragraphs before the day sections', async () => {
    await exportToDocx(makeTrip(), makeContent([]));

    const documentOptions = vi.mocked(Document).mock.calls[0][0] as {
      sections: [{ children: unknown[] }];
    };
    expect(documentOptions.sections[0].children[0]).toBe(headerSentinel);
  });

  it('builds the timeline section from the trip days and the timeline options', async () => {
    const days = [makeDay({ id: 1, day: 1, date: '2026-08-20' })];
    const options: ExportOptions = {
      timeline: { enabled: false, daysPerImage: 'all' },
      dayMap: { enabled: true },
    };

    await exportToDocx(makeTrip(), makeContent(days), options);

    expect(makeTimelineSection).toHaveBeenCalledWith(days, options.timeline);
  });

  it('builds one day map section per day with the day map options', async () => {
    const days = [
      makeDay({ id: 1, day: 1, date: '2026-08-20' }),
      makeDay({ id: 2, day: 2, date: '2026-08-21' }),
    ];
    const options: ExportOptions = {
      timeline: { enabled: true, daysPerImage: 4 },
      dayMap: { enabled: false },
    };

    await exportToDocx(makeTrip(), makeContent(days), options);

    expect(makeDayMapSection).toHaveBeenCalledTimes(2);
    expect(vi.mocked(makeDayMapSection).mock.calls).toEqual([
      [days[0], options.dayMap],
      [days[1], options.dayMap],
    ]);
  });

  it('draws day maps from days overlaid with the session-resolved locations', async () => {
    const day = makeDay({
      attractions: [makeAttraction({ id: 1, latitude: null })],
    });
    const located = makeDay({
      attractions: [makeAttraction({ id: 1, latitude: 25, longitude: 121 })],
    });
    vi.mocked(withResolvedGeo).mockReturnValue([located]);

    await exportToDocx(makeTrip(), makeContent([day]));

    expect(withResolvedGeo).toHaveBeenCalledWith([day]);
    expect(makeDayMapSection).toHaveBeenCalledWith(located, expect.anything());
  });

  it("places a day's map picture between its header and its notes", async () => {
    const dayHeader = { type: 'Paragraph', options: { day: 1 } };
    vi.mocked(makeDayHeading).mockReturnValueOnce(
      dayHeader as unknown as Paragraph,
    );

    await exportToDocx(makeTrip(), makeContent([makeDay()]));

    const documentOptions = vi.mocked(Document).mock.calls[0][0] as {
      sections: [{ children: unknown[] }];
    };
    const children = documentOptions.sections[0].children;
    expect(children.indexOf(dayHeader)).toBeLessThan(
      children.indexOf(dayMapSentinel),
    );
    expect(children.indexOf(dayMapSentinel)).toBeLessThan(
      children.indexOf(dayNotesSentinel),
    );
  });

  it('orders the cover, overview, timeline and first day', async () => {
    const dayHeader = { type: 'Paragraph', options: { day: 1 } };
    vi.mocked(makeDayHeading).mockReturnValueOnce(
      dayHeader as unknown as Paragraph,
    );

    await exportToDocx(makeTrip(), makeContent([makeDay()]));

    const documentOptions = vi.mocked(Document).mock.calls[0][0] as {
      sections: [{ children: unknown[] }];
    };
    const children = documentOptions.sections[0].children;
    expect(children.indexOf(headerSentinel)).toBeLessThan(
      children.indexOf(overviewSentinel),
    );
    expect(children.indexOf(overviewSentinel)).toBeLessThan(
      children.indexOf(timelineSentinel),
    );
    expect(children.indexOf(timelineSentinel)).toBeLessThan(
      children.indexOf(dayHeader),
    );
  });

  it('builds one heading per day', async () => {
    const days = [
      makeDay({ id: 1, day: 1, date: '2026-08-20' }),
      makeDay({ id: 2, day: 2, date: '2026-08-21' }),
    ];

    await exportToDocx(makeTrip(), makeContent(days));

    expect(vi.mocked(makeDayHeading).mock.calls).toEqual([
      [days[0]],
      [days[1]],
    ]);
  });

  it('calls makeAttractionTable once per attraction, in order', async () => {
    const a1 = makeAttraction({ id: 1, name: '晴空塔' });
    const a2 = makeAttraction({ id: 2, name: '淺草寺' });
    const day = makeDay({ attractions: [a1, a2] });

    await exportToDocx(makeTrip(), makeContent([day]));

    expect(makeAttractionTable).toHaveBeenCalledTimes(2);
    expect(vi.mocked(makeAttractionTable).mock.calls).toEqual([[a1], [a2]]);
  });

  it.each([
    {
      description: 'to the next attraction, with its name',
      fromAttractionId: 1,
      toAttractionId: 2,
      expectedToName: '淺草寺' as string | null,
    },
    {
      description: 'that skips an attraction as not',
      fromAttractionId: 1,
      toAttractionId: 3,
      expectedToName: null,
    },
    {
      description: 'that points backwards as not',
      fromAttractionId: 2,
      toAttractionId: 1,
      expectedToName: null,
    },
    {
      description: 'to a missing attraction as not',
      fromAttractionId: 1,
      toAttractionId: 999,
      expectedToName: null,
    },
  ])(
    'exports a connection $description',
    async ({ fromAttractionId, toAttractionId, expectedToName }) => {
      const a1 = makeAttraction({ id: 1, name: '晴空塔' });
      const a2 = makeAttraction({ id: 2, name: '淺草寺' });
      const a3 = makeAttraction({ id: 3, name: '上野公園' });
      const conn = makeConnection({ fromAttractionId, toAttractionId });
      const day = makeDay({ attractions: [a1, a2, a3], connections: [conn] });

      await exportToDocx(makeTrip(), makeContent([day]));

      if (expectedToName === null) {
        expect(makeTransportTable).not.toHaveBeenCalled();
      } else {
        expect(makeTransportTable).toHaveBeenCalledTimes(1);
        expect(makeTransportTable).toHaveBeenCalledWith(conn, expectedToName);
      }
    },
  );

  it('keeps each transport table right after its origin attraction', async () => {
    const tables = ['a1', 'conn', 'a2'].map(id => ({
      type: 'Table',
      options: { id },
    }));
    vi.mocked(makeAttractionTable)
      .mockResolvedValueOnce(tables[0] as unknown as Table)
      .mockResolvedValueOnce(tables[2] as unknown as Table);
    vi.mocked(makeTransportTable).mockResolvedValueOnce(
      tables[1] as unknown as Table,
    );
    const day = makeDay({
      attractions: [makeAttraction({ id: 1 }), makeAttraction({ id: 2 })],
      connections: [makeConnection({ fromAttractionId: 1, toAttractionId: 2 })],
    });

    await exportToDocx(makeTrip(), makeContent([day]));

    const documentOptions = vi.mocked(Document).mock.calls[0][0] as {
      sections: [{ children: unknown[] }];
    };
    const order = tables.map(t =>
      documentOptions.sections[0].children.indexOf(t),
    );
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);
  });

  it.each([
    {
      description: 'weather is disabled',
      enabled: false,
      locations: [{ id: 1, name: '東京' }] as DayLocation[],
      daysFromTodayValue: 0,
    },
    {
      description: 'the day has no locations',
      enabled: true,
      locations: [] as DayLocation[],
      daysFromTodayValue: 0,
    },
    {
      description: 'the day is in the past',
      enabled: true,
      locations: [{ id: 1, name: '東京' }] as DayLocation[],
      daysFromTodayValue: -1,
    },
  ])(
    'does not fetch weather when $description',
    async ({ enabled, locations, daysFromTodayValue }) => {
      vi.mocked(getWeatherEnabled).mockResolvedValue(enabled);
      vi.mocked(daysFromToday).mockReturnValue(daysFromTodayValue);
      const day = makeDay({ locations });

      await exportToDocx(makeTrip(), makeContent([day]));

      expect(fetchDailyWeather).not.toHaveBeenCalled();
    },
  );

  it('adds a weather paragraph when fetchDailyWeather resolves a success status', async () => {
    vi.mocked(daysFromToday).mockReturnValue(0);
    vi.mocked(fetchDailyWeather).mockResolvedValue(
      makeWeatherSuccess({
        resolvedName: '東京',
        description: '晴天',
        pop: 0,
      }),
    );
    const day = makeDay({ locations: [{ id: 1, name: '東京' }] });

    await exportToDocx(makeTrip(), makeContent([day]));

    expect(fetchDailyWeather).toHaveBeenCalledWith('東京', day.date);
    expect(
      textRuns().some(text => text.includes('東京') && text.includes('晴天')),
    ).toBe(true);
  });

  it('appends the rain probability text when pop is greater than 0', async () => {
    vi.mocked(daysFromToday).mockReturnValue(0);
    vi.mocked(fetchDailyWeather).mockResolvedValue(
      makeWeatherSuccess({
        resolvedName: '東京',
        icon: 'rain',
        description: '雨天',
        tempMin: 18,
        tempMax: 22,
        humidity: 80,
        pop: 60,
      }),
    );
    const day = makeDay({ locations: [{ id: 1, name: '東京' }] });

    await exportToDocx(makeTrip(), makeContent([day]));

    expect(textRuns().some(text => text.includes('☂ 60%'))).toBe(true);
  });

  it('adds no weather paragraph when fetchDailyWeather resolves a non-success status', async () => {
    vi.mocked(daysFromToday).mockReturnValue(0);
    vi.mocked(fetchDailyWeather).mockResolvedValue({ status: 'error' });
    const day = makeDay({ locations: [{ id: 1, name: '東京' }] });

    await exportToDocx(makeTrip(), makeContent([day]));

    expect(fetchDailyWeather).toHaveBeenCalled();
    expect(textRuns().some(text => text.includes('東京：'))).toBe(false);
  });

  it('builds the day notes section with the day', async () => {
    const day = makeDay({ notes: 'Bring an umbrella' });

    await exportToDocx(makeTrip(), makeContent([day]));

    expect(makeDayNotesSection).toHaveBeenCalledWith(day);
  });

  it("places the day notes section's paragraphs after the day's header and before its first attraction", async () => {
    const dayHeader = { type: 'Paragraph', options: { day: 1 } };
    const attractionTable = { type: 'Table', options: { attraction: 1 } };
    vi.mocked(makeDayHeading).mockReturnValueOnce(
      dayHeader as unknown as Paragraph,
    );
    vi.mocked(makeAttractionTable).mockResolvedValueOnce(
      attractionTable as unknown as Table,
    );
    const day = makeDay({ attractions: [makeAttraction()] });

    await exportToDocx(makeTrip(), makeContent([day]));

    const documentOptions = vi.mocked(Document).mock.calls[0][0] as {
      sections: [{ children: unknown[] }];
    };
    const children = documentOptions.sections[0].children;
    const headerIndex = children.indexOf(dayHeader);
    const notesIndex = children.indexOf(dayNotesSentinel);
    const attractionIndex = children.indexOf(attractionTable);
    expect(headerIndex).toBeLessThan(notesIndex);
    expect(notesIndex).toBeLessThan(attractionIndex);
  });
});
