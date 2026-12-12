import { DndContext } from '@dnd-kit/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { format, parseISO } from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useMapsStatus } from '@/hooks/useMapsStatus';
import { useWeatherEnabled } from '@/hooks/useWeatherEnabled';
import {
  makeAttraction,
  makeConnection,
  makeDay,
  makeLocation,
} from '@/test-utils/fixtures';
import RerenderHarness from '@/test-utils/RerenderHarness';
import type { Attraction, DayPlan, TravelConnection } from '@/types';
import { isPastDate } from '@/utils/date';

import DayPlanner from './index';

type ChildProps = Record<string, unknown>;

const { attractionCardRender, travelConnectionRender } = vi.hoisted(() => ({
  attractionCardRender: vi.fn<(props: ChildProps) => void>(),
  travelConnectionRender: vi.fn<(props: ChildProps) => void>(),
}));

vi.mock('@/utils/date', () => ({ isPastDate: vi.fn() }));
vi.mock('@/hooks/useWeatherEnabled', () => ({ useWeatherEnabled: vi.fn() }));
vi.mock('@/hooks/useMapsStatus', () => ({ useMapsStatus: vi.fn() }));

vi.mock('../AttractionCard', () => ({
  default: (props: {
    attraction: Attraction;
    onEdit: (a: Attraction) => void;
    onDelete: (id: number) => void;
    onDuplicate: (a: Attraction) => void;
  }) => {
    attractionCardRender(props);
    const { attraction, onEdit, onDelete, onDuplicate } = props;
    return (
      <div>
        <span>attraction-{attraction.id}</span>
        <button onClick={() => onEdit(attraction)}>edit-{attraction.id}</button>
        <button onClick={() => onDelete(attraction.id)}>
          delete-{attraction.id}
        </button>
        <button onClick={() => onDuplicate(attraction)}>
          duplicate-{attraction.id}
        </button>
      </div>
    );
  },
}));

vi.mock('../DayWeather', () => ({
  default: () => <div>day-weather</div>,
}));

vi.mock('../TravelConnectionItem', () => ({
  default: (props: {
    connection: TravelConnection;
    onEdit: (c: TravelConnection) => void;
    onDelete: (id: number) => void;
  }) => {
    travelConnectionRender(props);
    const { connection, onEdit, onDelete } = props;
    return (
      <div>
        <button onClick={() => onEdit(connection)}>
          connection-{connection.id}
        </button>
        <button onClick={() => onDelete(connection.id)}>
          delete-connection-{connection.id}
        </button>
      </div>
    );
  },
}));

vi.mock('./DayTabsBar', () => ({
  default: ({
    days,
    selectedIndex,
    onSelect,
  }: {
    days: DayPlan[];
    selectedIndex: number;
    onSelect: (dayIndex: number) => void;
  }) => (
    <div>
      <span>selected-{selectedIndex}</span>
      {days.map((day, index) => (
        <button key={day.id} onClick={() => onSelect(index)}>
          tab-{index}
        </button>
      ))}
    </div>
  ),
}));

vi.mock('./LocationChips', () => ({
  default: () => <div>location-chips</div>,
}));

function makeCallbacks() {
  return {
    onEditDayNote: vi.fn(),
    onOpenDayMap: vi.fn(),
    onAddAttraction: vi.fn(),
    onEditAttraction: vi.fn(),
    onDeleteAttraction: vi.fn(),
    onDuplicateAttraction: vi.fn(),
    onEditConnection: vi.fn(),
    onDeleteConnection: vi.fn(),
    onAddConnection: vi.fn(),
    onAddLocation: vi.fn(),
    onUpdateLocation: vi.fn(),
    onDeleteLocation: vi.fn(),
  };
}

/**
 * Builds a trip whose day at `dayIndex` is `day`, preceded by placeholder
 * days so the planner can be pointed at that index.
 */
function makeDays(day: DayPlan, dayIndex: number): DayPlan[] {
  const before = Array.from({ length: dayIndex }, (_, i) =>
    makeDay({ id: 1000 + i, day: i + 1 }),
  );
  return [...before, day];
}

function setupColumn(
  day: DayPlan,
  dayIndex = 0,
  callbacks = makeCallbacks(),
  compactCards?: boolean,
) {
  const onSelectDay = vi.fn();
  render(
    <DndContext>
      <DayPlanner
        days={makeDays(day, dayIndex)}
        selectedIndex={dayIndex}
        onSelectDay={onSelectDay}
        compactCards={compactCards}
        {...callbacks}
      />
    </DndContext>,
  );
  return { ...callbacks, onSelectDay };
}

/**
 * Renders a day with two attractions joined by a connection inside a
 * {@link RerenderHarness}, so the planner can be re-rendered without
 * re-rendering the surrounding `DndContext`.
 */
function setupHarnessedColumn(
  nextDay: (day: DayPlan) => DayPlan,
  callbacks = makeCallbacks(),
) {
  const day = makeDay({
    attractions: [makeAttraction({ id: 1 }), makeAttraction({ id: 2 })],
    connections: [makeConnection({ id: 5 })],
  });
  render(
    <DndContext>
      <RerenderHarness
        initialProps={{
          days: [day],
          selectedIndex: 0,
          onSelectDay: vi.fn(),
          ...callbacks,
        }}
        nextProps={props => ({ ...props, days: [nextDay(props.days[0])] })}
      >
        {props => <DayPlanner {...props} />}
      </RerenderHarness>
    </DndContext>,
  );
}

beforeEach(() => {
  attractionCardRender.mockClear();
  travelConnectionRender.mockClear();
  vi.mocked(isPastDate).mockReturnValue(false);
  vi.mocked(useWeatherEnabled).mockReturnValue(true);
  vi.mocked(useMapsStatus).mockReturnValue({ state: 'unavailable' });
});

describe('DayPlanner', () => {
  it('shows only the selected day and forwards tab selection', async () => {
    const user = userEvent.setup();
    const day = makeDay({
      id: 7,
      day: 2,
      attractions: [makeAttraction({ id: 77 })],
    });
    const callbacks = setupColumn(day, 1);

    expect(screen.getByText('selected-1')).toBeInTheDocument();
    expect(screen.getByText('attraction-77')).toBeInTheDocument();
    expect(screen.getByText('第 2 天')).toBeInTheDocument();

    await user.click(screen.getByText('tab-0'));

    expect(callbacks.onSelectDay).toHaveBeenCalledWith(0);
  });

  it('renders nothing when the selected index has no day', () => {
    render(
      <DndContext>
        <DayPlanner
          days={[]}
          selectedIndex={0}
          onSelectDay={vi.fn()}
          {...makeCallbacks()}
        />
      </DndContext>,
    );

    expect(
      screen.queryByRole('group', { name: '選擇日期' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /新增景點/ }),
    ).not.toBeInTheDocument();
  });

  it('renders the day number and the formatted date label', () => {
    const day = makeDay({ day: 5, date: '2026-08-20' });

    setupColumn(day);

    expect(screen.getByText('第 5 天')).toBeInTheDocument();
    const expectedLabel = format(parseISO('2026-08-20'), 'M/d (EEE)', {
      locale: zhTW,
    });
    expect(screen.getByText(expectedLabel)).toBeInTheDocument();
  });

  it('falls back to the raw date string when it cannot be parsed', () => {
    const day = makeDay({ date: 'not-a-date' });

    setupColumn(day);

    expect(screen.getByText('not-a-date')).toBeInTheDocument();
  });

  it('renders each attraction', () => {
    const day = makeDay({
      attractions: [makeAttraction({ id: 1 }), makeAttraction({ id: 2 })],
    });

    setupColumn(day);

    expect(screen.getByText('attraction-1')).toBeInTheDocument();
    expect(screen.getByText('attraction-2')).toBeInTheDocument();
  });

  it('renders the connection between two consecutive attractions when it exists', () => {
    const day = makeDay({
      attractions: [makeAttraction({ id: 1 }), makeAttraction({ id: 2 })],
      connections: [makeConnection({ id: 5 })],
    });

    setupColumn(day);

    expect(screen.getByText('connection-5')).toBeInTheDocument();
    expect(screen.queryByText('+ 新增移動資訊')).not.toBeInTheDocument();
  });

  it('shows an add-connection button between two consecutive attractions with no connection', async () => {
    const day = makeDay({
      attractions: [makeAttraction({ id: 1 }), makeAttraction({ id: 2 })],
    });
    const user = userEvent.setup();
    const callbacks = setupColumn(day, 2);

    await user.click(screen.getByText('+ 新增移動資訊'));

    expect(callbacks.onAddConnection).toHaveBeenCalledWith(2, 1, 2);
  });

  it('does not render a connector after the last attraction', () => {
    const day = makeDay({ attractions: [makeAttraction({ id: 1 })] });

    setupColumn(day);

    expect(screen.queryByText('+ 新增移動資訊')).not.toBeInTheDocument();
    expect(screen.queryByText(/^connection-/)).not.toBeInTheDocument();
  });

  it('calls onAddAttraction with the dayIndex when the add button is clicked', async () => {
    const user = userEvent.setup();
    const callbacks = setupColumn(makeDay(), 4);

    await user.click(screen.getByText('新增景點'));

    expect(callbacks.onAddAttraction).toHaveBeenCalledWith(4);
  });

  it('wraps attraction card callbacks with the dayIndex', async () => {
    const day = makeDay({ attractions: [makeAttraction({ id: 1 })] });
    const user = userEvent.setup();
    const callbacks = setupColumn(day, 2);

    await user.click(screen.getByText('edit-1'));
    await user.click(screen.getByText('delete-1'));
    await user.click(screen.getByText('duplicate-1'));

    expect(callbacks.onEditAttraction).toHaveBeenCalledWith(
      2,
      day.attractions[0],
    );
    expect(callbacks.onDeleteAttraction).toHaveBeenCalledWith(2, 1);
    expect(callbacks.onDuplicateAttraction).toHaveBeenCalledWith(
      2,
      day.attractions[0],
    );
  });

  it('wraps connection callbacks with the dayIndex', async () => {
    const connection = makeConnection({ id: 5 });
    const day = makeDay({
      attractions: [makeAttraction({ id: 1 }), makeAttraction({ id: 2 })],
      connections: [connection],
    });
    const user = userEvent.setup();
    const callbacks = setupColumn(day, 2);

    await user.click(screen.getByText('connection-5'));
    await user.click(screen.getByText('delete-connection-5'));

    expect(callbacks.onEditConnection).toHaveBeenCalledWith(2, connection);
    expect(callbacks.onDeleteConnection).toHaveBeenCalledWith(2, 5);
  });

  it('shows DayWeather when enabled, the day is not past, and locations exist', () => {
    const day = makeDay({ locations: [makeLocation()] });

    setupColumn(day);

    expect(screen.getByText('day-weather')).toBeInTheDocument();
  });

  it.each([
    {
      description: 'weather is disabled',
      enabled: false,
      isPast: false,
      locations: [makeLocation()],
    },
    {
      description: 'the day is in the past',
      enabled: true,
      isPast: true,
      locations: [makeLocation()],
    },
    {
      description: 'there are no locations',
      enabled: true,
      isPast: false,
      locations: [],
    },
  ])('hides DayWeather when $description', ({ enabled, isPast, locations }) => {
    vi.mocked(useWeatherEnabled).mockReturnValue(enabled);
    vi.mocked(isPastDate).mockReturnValue(isPast);
    const day = makeDay({ locations });

    setupColumn(day);

    expect(screen.queryByText('day-weather')).not.toBeInTheDocument();
  });

  it('always renders LocationChips', () => {
    setupColumn(makeDay());

    expect(screen.getByText('location-chips')).toBeInTheDocument();
  });

  it('calls onEditDayNote with the dayIndex when the notes edit button is clicked', async () => {
    const user = userEvent.setup();
    const callbacks = setupColumn(makeDay(), 3);

    await user.click(screen.getByLabelText('編輯日備註'));

    expect(callbacks.onEditDayNote).toHaveBeenCalledWith(3);
  });

  it('calls onOpenDayMap with the dayIndex when the map button is clicked', async () => {
    vi.mocked(useMapsStatus).mockReturnValue({ state: 'ready' });
    const user = userEvent.setup();
    const callbacks = setupColumn(makeDay(), 3);

    await user.click(screen.getByLabelText('檢視當日地圖'));

    expect(callbacks.onOpenDayMap).toHaveBeenCalledWith(3);
  });

  it('hides the map button while the map is unavailable', () => {
    setupColumn(makeDay());

    expect(screen.queryByLabelText('檢視當日地圖')).not.toBeInTheDocument();
  });

  it('keeps the map button inert when the daily quota is exhausted', async () => {
    vi.mocked(useMapsStatus).mockReturnValue({
      state: 'exhausted',
      resetAt: null,
    });
    const user = userEvent.setup();
    const callbacks = setupColumn(makeDay());

    await user.click(screen.getByLabelText('檢視當日地圖'));

    expect(callbacks.onOpenDayMap).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'omitted', compactCards: undefined, expected: false },
    { name: 'false', compactCards: false, expected: false },
    { name: 'true', compactCards: true, expected: true },
  ])(
    'passes compact=$expected to every card when compactCards is $name',
    ({ compactCards, expected }) => {
      const day = makeDay({
        attractions: [makeAttraction({ id: 1 }), makeAttraction({ id: 2 })],
      });

      setupColumn(day, 0, makeCallbacks(), compactCards);

      const compactValues = attractionCardRender.mock.calls.map(
        ([props]) => props.compact,
      );
      expect(compactValues.length).toBeGreaterThan(0);
      compactValues.forEach(value => expect(Boolean(value)).toBe(expected));
    },
  );

  describe('memoization', () => {
    it.each([
      {
        child: 'AttractionCard',
        spy: attractionCardRender,
        keys: ['attraction', 'onEdit', 'onDelete', 'onDuplicate'],
      },
      {
        child: 'TravelConnectionItem',
        spy: travelConnectionRender,
        keys: ['connection', 'onEdit', 'onDelete'],
      },
    ])(
      'keeps the props passed to $child stable when only the day object changes',
      ({ spy, keys }) => {
        setupHarnessedColumn(day => ({ ...day }));
        // The day renders several children, so compare each child's props
        // from the initial render with the same child's props from the
        // re-render (children render in the same order both times).
        const initialCalls = spy.mock.calls.slice();

        fireEvent.click(screen.getByText('rerender-harness'));

        const rerenderCalls = spy.mock.calls.slice(initialCalls.length);
        expect(rerenderCalls).toHaveLength(initialCalls.length);
        rerenderCalls.forEach(([latestProps], index) => {
          const [initialProps] = initialCalls[index];
          for (const key of keys) {
            expect(latestProps[key]).toBe(initialProps[key]);
          }
        });
      },
    );
  });
});
