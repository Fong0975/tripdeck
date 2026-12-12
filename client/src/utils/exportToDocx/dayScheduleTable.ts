import type { Table, TableRow } from 'docx';

import type { DayPlan } from '@/types';
import { isConnectionAdjacent } from '@/utils/connectionAdjacency';

import { makeAttractionRow } from './attractionRows';
import { makeTimeTable } from './timeTable';
import { makeTransportRow } from './transportRow';

/**
 * Builds a day's schedule: one table with a row per attraction, each followed
 * by the connection to the next one. Only adjacent connections are exported,
 * matching what the planner (DayPlanner) shows.
 *
 * @param day - The day to export.
 * @returns The table, or nothing when the day has no attractions.
 */
export async function makeDaySchedule(day: DayPlan): Promise<Table[]> {
  if (day.attractions.length === 0) {
    return [];
  }

  const orderedIds = day.attractions.map(a => a.id);
  const rows: TableRow[] = [];
  for (const attraction of day.attractions) {
    rows.push(await makeAttractionRow(attraction));

    const conn = day.connections.find(
      c =>
        c.fromAttractionId === attraction.id &&
        isConnectionAdjacent(c, orderedIds),
    );
    if (conn) {
      rows.push(await makeTransportRow(conn));
    }
  }

  return [makeTimeTable('行程', rows)];
}
