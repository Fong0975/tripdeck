import {
  type CollisionDetection,
  type DragStartEvent,
  MeasuringStrategy,
} from '@dnd-kit/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createMatchMedia } from '@/test-utils/dom';
import {
  makeAttraction,
  makeBoardDays,
  makeContent,
} from '@/test-utils/fixtures';

import { tabFirstCollisionDetection } from './collisionDetection';
import PlannerLayout from './PlannerLayout';

// `sensors: []` means no real drag can ever begin, which would otherwise
// leave `@dnd-kit/core`'s real `DragOverlay` gated behind its own internal
// active state. Only `DragOverlay` is stubbed so the component's own
// `activeAttractionId` conditional can be exercised directly.
// `DndContext` is replaced by a pass-through that records the `onDragStart`
// and `collisionDetection` it was given, so a drag start can be simulated
// without real pointer events.
const dndContext = vi.hoisted(() => ({
  onDragStart: undefined as ((event: DragStartEvent) => void) | undefined,
  collisionDetection: undefined as CollisionDetection | undefined,
  measuring: undefined as unknown,
}));

vi.mock('@dnd-kit/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    DndContext: ({
      children,
      onDragStart,
      collisionDetection,
      measuring,
    }: {
      children: ReactNode;
      onDragStart: (event: DragStartEvent) => void;
      collisionDetection: CollisionDetection;
      measuring: unknown;
    }) => {
      dndContext.onDragStart = onDragStart;
      dndContext.collisionDetection = collisionDetection;
      dndContext.measuring = measuring;
      return children;
    },
    DragOverlay: ({ children }: { children: ReactNode }) => children,
  };
});

vi.mock('@/components/AttractionCard', () => ({
  default: (props: { compact?: boolean }) => (
    <div>attraction-card-compact-{String(Boolean(props.compact))}</div>
  ),
}));

vi.mock('@/components/DayPlanner', () => ({
  default: (props: {
    selectedIndex: number;
    onSelectDay: (i: number) => void;
    onAddAttraction: (d: number | null) => void;
    onEditDayNote: (d: number) => void;
    compactCards?: boolean;
  }) => (
    <div>
      <span>day-planner-{props.selectedIndex}</span>
      <span>compact-cards-{String(props.compactCards)}</span>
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
    dropDisabled?: boolean;
  }) => (
    <div>
      <span>unscheduled-count-{props.attractions.length}</span>
      <span>drop-disabled-{String(props.dropDisabled)}</span>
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

vi.mock('@/components/UnscheduledPanel/UnscheduledTab', () => ({
  default: (props: {
    count: number;
    controlsId: string;
    expanded: boolean;
    onToggle: () => void;
    dropDisabled: boolean;
  }) => (
    <button
      type='button'
      aria-label={props.expanded ? '收合未排程景點' : '展開未排程景點'}
      aria-expanded={props.expanded}
      aria-controls={props.controlsId}
      onClick={props.onToggle}
    >
      tab-count-{props.count}
      <span>tab-drop-disabled-{String(props.dropDisabled)}</span>
    </button>
  ),
}));

const unscheduled = [makeAttraction({ id: 90, name: 'Pool A' })];

/** Makes `(min-width: 1024px)` match (desktop) or not (the default, mobile). */
function mockDesktop(matches: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(createMatchMedia(matches));
}

function getPanel(): HTMLElement {
  return document.getElementById('unscheduled-panel')!;
}

/** The element that slides the drawer and its tab in and out. */
function getDrawer(): HTMLElement {
  return getPanel().parentElement!;
}

const COLLAPSED_CLASS = 'translate-x-[calc(3.5rem-100%)]';

afterEach(() => {
  vi.restoreAllMocks();
});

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
  it('lets a tab under the pointer win drops over the lists', () => {
    renderLayout();

    expect(dndContext.collisionDetection).toBe(tabFirstCollisionDetection);
  });

  it('keeps re-measuring droppables while cards change height during a drag', () => {
    renderLayout();

    expect(dndContext.measuring).toEqual({
      droppable: { strategy: MeasuringStrategy.Always },
    });
  });

  it.each([
    {
      description: 'no drag is active',
      activeAttractionId: null,
      expected: false,
    },
    { description: 'a drag is active', activeAttractionId: 10, expected: true },
  ])(
    'sets compactCards to $expected when $description',
    ({ activeAttractionId, expected }) => {
      renderLayout({
        activeAttractionId,
        getActiveAttraction: vi.fn(() => undefined),
      });

      expect(screen.getByText(`compact-cards-${expected}`)).toBeInTheDocument();
    },
  );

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

  it('renders the day planner in its own labelled block next to the panel', () => {
    renderLayout();

    const dayBlock = screen.getByRole('region', { name: '每日行程' });
    expect(dayBlock).toHaveTextContent('day-planner-1');
    expect(getPanel()).toHaveTextContent('unscheduled-count-1');
    expect(getPanel()).not.toContainElement(dayBlock);
  });

  describe('on a small screen', () => {
    it('starts collapsed behind an expand button', () => {
      mockDesktop(false);
      renderLayout();

      const expand = screen.getByRole('button', { name: '展開未排程景點' });
      expect(expand).toHaveAttribute('aria-expanded', 'false');
      expect(expand).toHaveAttribute('aria-controls', 'unscheduled-panel');
      expect(expand).toHaveTextContent('tab-count-1');
      expect(screen.getByText('tab-drop-disabled-false')).toBeInTheDocument();
      expect(getPanel()).toHaveAttribute('inert');
      expect(getDrawer()).toHaveClass(COLLAPSED_CLASS);
      expect(getDrawer()).not.toHaveClass('translate-x-0');
      expect(getDrawer()).toContainElement(expand);
      expect(screen.getByText('drop-disabled-true')).toBeInTheDocument();
    });

    it('expands when the tab is clicked', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      renderLayout();

      await user.click(screen.getByRole('button', { name: '展開未排程景點' }));

      expect(
        screen.getByRole('button', { name: '收合未排程景點' }),
      ).toHaveAttribute('aria-expanded', 'true');
      expect(getPanel()).not.toHaveAttribute('inert');
      expect(getDrawer()).toHaveClass('translate-x-0');
      expect(getDrawer()).not.toHaveClass(COLLAPSED_CLASS);
      expect(screen.getByText('drop-disabled-false')).toBeInTheDocument();
      expect(screen.getByText('tab-drop-disabled-true')).toBeInTheDocument();
    });

    it('keeps the tab next to the open drawer and collapses it when pressed', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      renderLayout();
      await user.click(screen.getByRole('button', { name: '展開未排程景點' }));

      const tab = screen.getByRole('button', { name: '收合未排程景點' });
      expect(getDrawer()).toContainElement(tab);
      // The tab must sit right after the panel inside the sliding wrapper; no role or text exposes that order.
      // eslint-disable-next-line testing-library/no-node-access
      expect(getPanel().nextElementSibling).toBe(tab);

      await user.click(tab);

      expect(getDrawer()).toHaveClass(COLLAPSED_CLASS);
      expect(getPanel()).toHaveAttribute('inert');
      expect(
        screen.getByRole('button', { name: '展開未排程景點' }),
      ).toHaveAttribute('aria-expanded', 'false');
    });

    it('collapses when a drag starts and still forwards the drag start', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      const { props } = renderLayout();
      await user.click(screen.getByRole('button', { name: '展開未排程景點' }));
      const event = { active: { id: 90 } } as unknown as DragStartEvent;

      act(() => dndContext.onDragStart?.(event));

      expect(getDrawer()).toHaveClass(COLLAPSED_CLASS);
      expect(screen.getByText('drop-disabled-true')).toBeInTheDocument();
      expect(screen.getByText('tab-drop-disabled-false')).toBeInTheDocument();
      expect(props.onDragStart).toHaveBeenCalledWith(event);
    });

    it('keeps the collapsed panel interactive while a drag is active', () => {
      mockDesktop(false);
      renderLayout({
        activeAttractionId: 90,
        getActiveAttraction: vi.fn(() => unscheduled[0]),
      });

      expect(getPanel()).not.toHaveAttribute('inert');
      expect(screen.getByText('drop-disabled-true')).toBeInTheDocument();
    });
  });

  describe('on a desktop screen', () => {
    it('never treats the panel as collapsed', () => {
      mockDesktop(true);
      renderLayout();

      expect(getPanel()).not.toHaveAttribute('inert');
      expect(screen.getByText('drop-disabled-false')).toBeInTheDocument();
      expect(screen.getByText('tab-drop-disabled-true')).toBeInTheDocument();
    });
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
      expect(screen.queryByText('attraction-card-compact-true') !== null).toBe(
        expectCard,
      );
      expect(
        screen.queryByText('attraction-card-compact-false'),
      ).not.toBeInTheDocument();
    },
  );
});
