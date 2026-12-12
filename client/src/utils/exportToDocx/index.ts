import { Packer } from 'docx';

import type { Trip, TripContent } from '@/types';
import { downloadBlob } from '@/utils/download';
import { withResolvedGeo } from '@/utils/mapsApi/geoCache';
import { getWeatherEnabled } from '@/utils/weatherApi';

import { mapWithConcurrency } from './concurrency';
import { makeDaySectionTasks, type DocTask } from './daySection';
import { makeDocument } from './documentSetup';
import type { ExportOptions } from './exportOptions';
import { makeHeaderSection } from './headerSection';
import { makeOverviewSection } from './overviewSection';
import { makeTimelineSection } from './timelineSection';

/**
 * Maximum number of content tasks (each typically fetching images or weather)
 * run at once while building the document.
 */
const EXPORT_CONCURRENCY = 4;

/**
 * Builds a Word document for the trip (cover, overview table, timeline
 * picture, then one section per day, each opening with its date heading and
 * map picture) and downloads it as `<trip title>.docx`. Image and weather fetches run with
 * bounded concurrency; the document order always follows the itinerary.
 *
 * @param trip - The trip whose metadata forms the header section.
 * @param content - The trip's day plans.
 * @param options - The user's export settings.
 */
export async function exportToDocx(
  trip: Trip,
  content: TripContent,
  options: ExportOptions,
): Promise<void> {
  const isWeatherEnabled = await getWeatherEnabled();
  // Locations resolved while browsing the trip live in a session cache, not in
  // the loaded content, so overlay them for the day map pictures.
  const locatedDays = withResolvedGeo(content.days);

  const tasks: DocTask[] = [
    () => makeHeaderSection(trip, content.days.length),
    () => Promise.resolve(makeOverviewSection(content.days)),
    () => makeTimelineSection(content.days, options.timeline),
    ...locatedDays.flatMap(day =>
      makeDaySectionTasks(day, isWeatherEnabled, options.dayMap),
    ),
  ];
  const children = (
    await mapWithConcurrency(tasks, EXPORT_CONCURRENCY, task => task())
  ).flat();

  const doc = makeDocument(trip, children);
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `${trip.title}.docx`);
}
