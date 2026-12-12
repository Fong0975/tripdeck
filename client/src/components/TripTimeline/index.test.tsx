import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makeAttraction, makeDay } from '@/test-utils/fixtures';
import type { DayPlan } from '@/types';

import TripTimeline from './index';

function makeDays(): DayPlan[] {
  return [
    makeDay({
      id: 1,
      day: 1,
      date: '2026-01-01',
      attractions: [
        makeAttraction({
          id: 10,
          name: 'Museum',
          startTime: '09:00',
          endTime: '11:00',
        }),
        makeAttraction({
          id: 11,
          name: 'Cafe',
          startTime: '10:00',
          endTime: '12:00',
        }),
        makeAttraction({ id: 12, name: 'Market' }),
      ],
    }),
    makeDay({ id: 2, day: 2, date: '2026-01-02' }),
  ];
}

function mountTimeline(days = makeDays()) {
  render(<TripTimeline days={days} />);
}

describe('TripTimeline', () => {
  it('omits its title but keeps the labelled section without a heading', () => {
    render(<TripTimeline days={[]} showHeading={false} />);

    expect(
      screen.getByRole('region', { name: '行程時間軸' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('renders a labelled section with a title and one header per day', () => {
    mountTimeline();

    expect(
      screen.getByRole('region', { name: '行程時間軸' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: '行程時間軸' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Day 1')).toBeInTheDocument();
    expect(screen.getByText('Day 2')).toBeInTheDocument();
  });

  it('shows scheduled attractions with their times', () => {
    mountTimeline();

    expect(screen.getByText('Museum')).toBeInTheDocument();
    expect(screen.getByText('09:00–11:00')).toBeInTheDocument();
    expect(screen.getByText('Cafe')).toBeInTheDocument();
  });

  it('lists attractions without a time in the unscheduled section', () => {
    mountTimeline();

    expect(screen.getByText('未排時間')).toBeInTheDocument();
    expect(screen.getByText('Market')).toBeInTheDocument();
  });

  it.each([
    {
      description: 'no day has a scheduled attraction',
      days: [makeDay({ attractions: [makeAttraction({ name: 'Market' })] })],
      text: '尚未為任何景點設定時間',
    },
    { description: 'the trip has no days', days: [], text: '尚無行程可顯示' },
  ])('shows an empty state when $description', ({ days, text }) => {
    mountTimeline(days);

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('omits the unscheduled section when every attraction has a time', () => {
    mountTimeline([
      makeDay({
        attractions: [
          makeAttraction({
            name: 'Museum',
            startTime: '09:00',
            endTime: '10:00',
          }),
        ],
      }),
    ]);

    expect(screen.queryByText('未排時間')).not.toBeInTheDocument();
  });

  it('replaces the time grid with a hint and a plain list per day while no attraction has a time', () => {
    mountTimeline([
      makeDay({
        id: 1,
        day: 1,
        date: '2026-01-01',
        attractions: [
          makeAttraction({ id: 1, name: 'Market' }),
          makeAttraction({ id: 2, name: 'Temple' }),
        ],
      }),
      makeDay({ id: 2, day: 2, date: '2026-01-02' }),
    ]);

    expect(
      screen.getByText('為景點填入開始與結束時間後，就會在這裡排成時間軸。'),
    ).toBeInTheDocument();
    expect(screen.getByText('Day 1')).toBeInTheDocument();
    expect(screen.getByText('Market')).toBeInTheDocument();
    expect(screen.getByText('Temple')).toBeInTheDocument();
    expect(screen.getByText('Day 2')).toBeInTheDocument();
    expect(screen.getByText('尚無景點')).toBeInTheDocument();
    expect(screen.queryByText('未排時間')).not.toBeInTheDocument();
  });
});
