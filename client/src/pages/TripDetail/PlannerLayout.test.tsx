import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  makeAttraction,
  makeBoardDays,
  makeContent,
} from '@/test-utils/fixtures';

import PlannerLayout from './PlannerLayout';

// `sensors: []` means no real drag can ever begin, which would otherwise
// leave `@dnd-kit/core`'s real `DragOverlay` gated behind its own internal
// active state. Only `DragOverlay` is stubbed so the component's own
// `activeAttractionId` conditional can be exercised directly.
vi.mock('@dnd-kit/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    DragOverlay: ({ children }: { children: ReactNode }) => children,
  };
});

vi.mock('@/components/AttractionCard', () => ({
  default: () => <div>attraction-card</div>,
}));

vi.mock('@/components/DayPlanner', () => ({
  default: (props: {
    selectedIndex: number;
    onSelectDay: (i: number) => void;
    onAddAttraction: (d: number | null) => void;
    onEditDayNote: (d: number) => void;
  }) => (
    <div>
      <span>day-planner-{props.selectedIndex}</span>
      <button onClick={() => props.onSelectDay(1)}>select-day</button>
      <button onClick={() => props.onAddAttraction(props.selectedIndex)}>
        add-day-attraction
      </button>
      <button onClick={() => props.onEditDayNote(props.selectedIndex)}>
        edit-day-note
      </button>
    </div>
  ),
}));

vi.mock('@/components/UnscheduledPanel', () => ({
  default: (props: {
    attractions: { id: number }[];
    onAdd: () => void;
    onEdit: (a: { id: number }) => void;
    onDelete: (id: number) => void;
    onDuplicate: (a: { id: number }) => void;
  }) => (
    <div>
      <span>unscheduled-count-{props.attractions.length}</span>
      <button onClick={props.onAdd}>add-unscheduled</button>
      <button onClick={() => props.onEdit(props.attractions[0])}>
        edit-unscheduled
      </button>
      <button onClick={() => props.onDelete(props.attractions[0].id)}>
        delete-unscheduled
      </button>
      <button onClick={() => props.onDuplicate(props.attractions[0])}>
        duplicate-unscheduled
      </button>
    </div>
  ),
}));

const unscheduled = [makeAttraction({ id: 90, name: 'Pool A' })];

function renderLayout(
  overrides: Partial<Parameters<typeof PlannerLayout>[0]> = {},
) {
  const props: Parameters<typeof PlannerLayout>[0] = {
    content: {
      ...makeContent(makeBoardDays()),
      unscheduledAttractions: unscheduled,
    },
    selectedDayIndex: 1,
    onSelectDay: vi.fn(),
    sensors: [],
    onDragStart: vi.fn(),
    onDragEnd: vi.fn(),
    activeAttractionId: null,
    getActiveAttraction: vi.fn(() => undefined),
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
    ...overrides,
  };
  render(<PlannerLayout {...props} />);
  return { props };
}

describe('PlannerLayout', () => {
  it('renders the unscheduled panel and the day planner for the selected day', () => {
    renderLayout();

    expect(screen.getByText('unscheduled-count-1')).toBeInTheDocument();
    expect(screen.getByText('day-planner-1')).toBeInTheDocument();
  });

  it('forwards day selection and per-day callbacks to the day planner', async () => {
    const user = userEvent.setup();
    const { props } = renderLayout();

    await user.click(screen.getByText('select-day'));
    await user.click(screen.getByText('add-day-attraction'));
    await user.click(screen.getByText('edit-day-note'));

    expect(props.onSelectDay).toHaveBeenCalledWith(1);
    expect(props.onAddAttraction).toHaveBeenCalledWith(1);
    expect(props.onEditDayNote).toHaveBeenCalledWith(1);
  });

  it('calls the attraction callbacks with a null dayIndex for unscheduled attractions', async () => {
    const user = userEvent.setup();
    const { props } = renderLayout();

    await user.click(screen.getByText('add-unscheduled'));
    await user.click(screen.getByText('edit-unscheduled'));
    await user.click(screen.getByText('delete-unscheduled'));
    await user.click(screen.getByText('duplicate-unscheduled'));

    expect(props.onAddAttraction).toHaveBeenCalledWith(null);
    expect(props.onEditAttraction).toHaveBeenCalledWith(null, unscheduled[0]);
    expect(props.onDeleteAttraction).toHaveBeenCalledWith(null, 90);
    expect(props.onDuplicateAttraction).toHaveBeenCalledWith(
      null,
      unscheduled[0],
    );
  });

  it.each([
    {
      description: 'no drag is active',
      activeAttractionId: null,
      found: false,
      expectLookups: 0,
      expectCard: false,
    },
    {
      description: 'the active attraction is found',
      activeAttractionId: 10,
      found: true,
      expectLookups: 1,
      expectCard: true,
    },
    {
      description: 'the active attraction cannot be found',
      activeAttractionId: 999,
      found: false,
      expectLookups: 1,
      expectCard: false,
    },
  ])(
    'renders the drag overlay card only when $description yields an attraction',
    ({ activeAttractionId, found, expectLookups, expectCard }) => {
      const getActiveAttraction = vi.fn(() =>
        found ? makeAttraction({ id: 10, name: 'Attraction A' }) : undefined,
      );

      renderLayout({ activeAttractionId, getActiveAttraction });

      expect(getActiveAttraction).toHaveBeenCalledTimes(expectLookups);
      expect(screen.queryByText('attraction-card') !== null).toBe(expectCard);
    },
  );
});
