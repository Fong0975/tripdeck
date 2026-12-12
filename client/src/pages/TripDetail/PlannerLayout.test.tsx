import {
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  MeasuringStrategy,
} from '@dnd-kit/core';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DayMapPanelProps } from '@/components/DayMap/DayMapPanel';
import { useMapsStatus } from '@/hooks/useMapsStatus';
import { createMatchMedia } from '@/test-utils/dom';
import {
  makeAttraction,
  makeBoardDays,
  makeContent,
} from '@/test-utils/fixtures';

import { tabFirstCollisionDetection } from './collisionDetection';
import PlannerLayout from './PlannerLayout';
import { HOVER_OPEN_DELAY_MS } from './useDragHoverOpen';

// `sensors: []` means no real drag can ever begin, which would otherwise
// leave `@dnd-kit/core`'s real `DragOverlay` gated behind its own internal
// active state. Only `DragOverlay` is stubbed so the component's own
// `activeAttractionId` conditional can be exercised directly.
// `DndContext` is replaced by a pass-through that records the `onDragStart`
// and `collisionDetection` it was given, so a drag start can be simulated
// without real pointer events.
const dndContext = vi.hoisted(() => ({
  onDragStart: undefined as ((event: DragStartEvent) => void) | undefined,
  onDragOver: undefined as ((event: DragOverEvent) => void) | undefined,
  onDragEnd: undefined as ((event: DragEndEvent) => void) | undefined,
  onDragCancel: undefined as (() => void) | undefined,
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
      onDragOver,
      onDragEnd,
      onDragCancel,
      collisionDetection,
      measuring,
    }: {
      children: ReactNode;
      onDragStart: (event: DragStartEvent) => void;
      onDragOver: (event: DragOverEvent) => void;
      onDragEnd: (event: DragEndEvent) => void;
      onDragCancel: () => void;
      collisionDetection: CollisionDetection;
      measuring: unknown;
    }) => {
      dndContext.onDragStart = onDragStart;
      dndContext.onDragOver = onDragOver;
      dndContext.onDragEnd = onDragEnd;
      dndContext.onDragCancel = onDragCancel;
      dndContext.collisionDetection = collisionDetection;
      dndContext.measuring = measuring;
      return children;
    },
    DragOverlay: ({ children }: { children: ReactNode }) => children,
  };
});

vi.mock('@/hooks/useMapsStatus', () => ({ useMapsStatus: vi.fn() }));

vi.mock('@/components/DayMap/DayMapSection', () => ({
  default: (props: DayMapPanelProps) => (
    <div>
      <span>
        map-trip-{props.tripId}-day-{props.activeIndex}-unscheduled-
        {props.unscheduledAttractions.length}
      </span>
      <button onClick={() => props.onSelectDay(2)}>select-map-day</button>
    </div>
  ),
}));

vi.mock('@/components/AttractionCard', () => ({
  default: (props: { compact?: boolean }) => (
    <div>attraction-card-compact-{String(Boolean(props.compact))}</div>
  ),
}));

vi.mock('@/components/DayPlanner', () => ({
  default: (props: {
    selectedIndex: number;
    onSelectDay: (i: number) => void;
    onEditDayNote: (d: number) => void;
    compactCards?: boolean;
    dropHighlighted?: boolean;
  }) => (
    <div>
      <span>day-planner-{props.selectedIndex}</span>
      <span>day-drop-highlighted-{String(props.dropHighlighted)}</span>
      <span>compact-cards-{String(props.compactCards)}</span>
      <button onClick={() => props.onSelectDay(1)}>select-day</button>
      <button onClick={() => props.onEditDayNote(props.selectedIndex)}>
        edit-day-note
      </button>
    </div>
  ),
}));

vi.mock('@/components/TripTimeline', () => ({
  default: (props: { days: unknown[] }) => (
    <div>timeline-days-{props.days.length}</div>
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
    compactCards?: boolean;
  }) => (
    <div>
      <span>unscheduled-count-{props.attractions.length}</span>
      <span>drop-disabled-{String(props.dropDisabled)}</span>
      <span>unscheduled-compact-{String(Boolean(props.compactCards))}</span>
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
    onToggle: () => void;
    alwaysOpen?: boolean;
    highlighted?: boolean;
    className: string;
  }) => (
    <button
      type='button'
      aria-label={props.alwaysOpen ? '景點' : '展開景點'}
      aria-expanded={props.alwaysOpen ? undefined : false}
      aria-controls={props.controlsId}
      data-classname={props.className}
      onClick={props.onToggle}
    >
      tab-count-{props.count}
      <span>tab-always-open-{String(Boolean(props.alwaysOpen))}</span>
      <span>tab-highlighted-{String(Boolean(props.highlighted))}</span>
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

function getTimelinePanel(): HTMLElement {
  return document.getElementById('timeline-panel')!;
}

/**
 * The element around the timeline panel: the sliding frame of the drawer on
 * a small screen, or the resizing `DesktopSidePanel` frame on a large one.
 */
function getTimelineDrawer(): HTMLElement {
  return getTimelinePanel().parentElement!;
}

/** The element that slides the drawer and its tab in and out. */
function getDrawer(): HTMLElement {
  return getPanel().parentElement!;
}

/** Which chevron icon a button shows; lucide icons are bare svgs with no accessible name. */
function shownChevron(button: HTMLElement): 'left' | 'right' | null {
  // eslint-disable-next-line testing-library/no-node-access
  const icon = button.querySelector('svg');
  if (!icon) {
    return null;
  }
  return icon.classList.contains('lucide-chevrons-left') ? 'left' : 'right';
}

/** The touch area wrapping a `DrawerTab` button. */
function getTabArea(button: HTMLElement): HTMLElement {
  // The touch area has no role or text of its own to query by.

  return button.parentElement!;
}

const COLLAPSED_CLASS = '-translate-x-full';

const dayCount = makeBoardDays().length;

/**
 * Asserts which large-screen view is shown: the unscheduled list (`default`),
 * the timeline panel sized like the unscheduled column (`column`) or the
 * same panel expanded over the planner (`overlay`). The timeline mock renders
 * once per mounted `TripTimeline`, so counting it shows it is never mounted
 * twice.
 */
function expectDesktopView(view: 'default' | 'column' | 'overlay') {
  const timelines = screen.queryAllByText(/^timeline-days-/);

  if (view === 'default') {
    // The panel is only identifiable by its id.
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.getElementById('timeline-panel')).not.toBeInTheDocument();
    expect(getPanel()).not.toHaveAttribute('inert');
    expect(getPanel()).not.toHaveClass('lg:hidden');
    expect(timelines).toHaveLength(0);
    return;
  }

  expect(getPanel()).toHaveAttribute('inert');
  expect(getPanel()).toHaveClass('lg:hidden');
  expect(timelines).toHaveLength(1);
  expect(getTimelinePanel()).toHaveTextContent(`timeline-days-${dayCount}`);
  const frame = getTimelineDrawer();
  if (view === 'column') {
    expect(frame).toHaveClass('inset-y-6', 'rounded-r-2xl');
    expect(frame).not.toHaveClass('w-full');
    expect(
      within(frame).queryByRole('button', { name: '收合時間軸' }),
    ).not.toBeInTheDocument();
  } else {
    expect(frame).toHaveClass('inset-y-6', 'w-full');
    expect(
      within(frame).getByRole('button', { name: '收合時間軸' }),
    ).toBeInTheDocument();
  }
}

beforeEach(() => {
  vi.mocked(useMapsStatus).mockReturnValue({ state: 'ready' });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderLayout(
  overrides: Partial<Parameters<typeof PlannerLayout>[0]> = {},
) {
  const props: Parameters<typeof PlannerLayout>[0] = {
    tripId: 7,
    content: {
      ...makeContent(makeBoardDays()),
      unscheduledAttractions: unscheduled,
    },
    selectedDayIndex: 1,
    onSelectDay: vi.fn(),
    sensors: [],
    onDragStart: vi.fn(),
    onDragOver: vi.fn(),
    onDragEnd: vi.fn(),
    onDragCancel: vi.fn(),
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
      expect(
        screen.getByText(`unscheduled-compact-${expected}`),
      ).toBeInTheDocument();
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
    await user.click(screen.getByText('edit-day-note'));

    expect(props.onSelectDay).toHaveBeenCalledWith(1);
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
    it('keeps the bar and the drawers out of the scrolling day itinerary', () => {
      mockDesktop(false);
      renderLayout();

      const dayBlock = screen.getByRole('region', { name: '每日行程' });
      expect(dayBlock).toHaveClass('overflow-y-auto');
      for (const fixed of [
        screen.getByRole('button', { name: '展開景點' }),
        getPanel(),
        getTimelinePanel(),
      ]) {
        expect(dayBlock).not.toContainElement(fixed);
      }
    });

    it('starts collapsed behind an expand button in the bottom bar', () => {
      mockDesktop(false);
      renderLayout();

      const expand = screen.getByRole('button', { name: '展開景點' });
      expect(expand).toHaveAttribute('aria-expanded', 'false');
      expect(expand).toHaveAttribute('aria-controls', 'unscheduled-panel');
      expect(expand).toHaveTextContent('1');
      expect(getPanel()).toHaveAttribute('inert');
      expect(getDrawer()).toHaveClass(COLLAPSED_CLASS);
      expect(getDrawer()).not.toHaveClass('translate-x-0');
      expect(getDrawer()).not.toContainElement(expand);
      expect(screen.getByText('drop-disabled-true')).toBeInTheDocument();
    });

    it('expands when its bar button is clicked', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      renderLayout();

      await user.click(screen.getByRole('button', { name: '展開景點' }));

      expect(screen.getByRole('button', { name: '收合景點' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      expect(getPanel()).not.toHaveAttribute('inert');
      expect(getDrawer()).toHaveClass('translate-x-0');
      expect(getDrawer()).not.toHaveClass(COLLAPSED_CLASS);
      expect(screen.getByText('drop-disabled-false')).toBeInTheDocument();
    });

    it('keeps the bar button outside the open drawer and collapses it when pressed', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      renderLayout();
      await user.click(screen.getByRole('button', { name: '展開景點' }));

      const tab = screen.getByRole('button', { name: '收合景點' });
      expect(getDrawer()).not.toContainElement(tab);

      await user.click(tab);

      expect(getDrawer()).toHaveClass(COLLAPSED_CLASS);
      expect(getPanel()).toHaveAttribute('inert');
      expect(screen.getByRole('button', { name: '展開景點' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    it('collapses when a drag starts and still forwards the drag start', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      const { props } = renderLayout();
      await user.click(screen.getByRole('button', { name: '展開景點' }));
      const event = { active: { id: 90 } } as unknown as DragStartEvent;

      act(() => dndContext.onDragStart?.(event));

      expect(getDrawer()).toHaveClass(COLLAPSED_CLASS);
      expect(screen.getByText('drop-disabled-true')).toBeInTheDocument();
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

  describe('timeline drawer', () => {
    it('renders the timeline of every day inside its panel', () => {
      mockDesktop(false);
      renderLayout();

      expect(getTimelinePanel()).toHaveTextContent(`timeline-days-${dayCount}`);
    });

    it('starts collapsed behind its own bar button on a small screen', () => {
      mockDesktop(false);
      renderLayout();

      const tab = screen.getByRole('button', { name: '展開時間軸' });
      expect(tab).toHaveAttribute('aria-expanded', 'false');
      expect(tab).toHaveAttribute('aria-controls', 'timeline-panel');
      expect(screen.getByRole('button', { name: '展開景點' })).toBeVisible();
      expect(getTimelinePanel()).toHaveAttribute('inert');
      expect(getTimelineDrawer()).toHaveClass(COLLAPSED_CLASS);
      expect(getTimelineDrawer()).not.toContainElement(tab);
    });

    it('expands when its button is clicked and collapses when it is pressed again', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      renderLayout();

      await user.click(screen.getByRole('button', { name: '展開時間軸' }));

      expect(getTimelinePanel()).not.toHaveAttribute('inert');
      expect(getTimelineDrawer()).toHaveClass('translate-x-0');

      await user.click(screen.getByRole('button', { name: '收合時間軸' }));

      expect(getTimelinePanel()).toHaveAttribute('inert');
      expect(getTimelineDrawer()).toHaveClass(COLLAPSED_CLASS);
    });

    it.each([
      {
        description: 'opening the timeline collapses the unscheduled drawer',
        first: '展開景點',
        second: '展開時間軸',
        collapsedAfter: 'unscheduled',
      },
      {
        description: 'opening the unscheduled drawer collapses the timeline',
        first: '展開時間軸',
        second: '展開景點',
        collapsedAfter: 'timeline',
      },
    ])(
      'keeps one drawer open at a time: $description',
      async ({ first, second, collapsedAfter }) => {
        const user = userEvent.setup();
        mockDesktop(false);
        renderLayout();

        await user.click(screen.getByRole('button', { name: first }));
        await user.click(screen.getByRole('button', { name: second }));

        const collapsed =
          collapsedAfter === 'unscheduled' ? getDrawer() : getTimelineDrawer();
        const open =
          collapsedAfter === 'unscheduled' ? getTimelineDrawer() : getDrawer();
        expect(collapsed).toHaveClass(COLLAPSED_CLASS);
        expect(open).toHaveClass('translate-x-0');
      },
    );

    it('collapses when a drag starts', async () => {
      const user = userEvent.setup();
      mockDesktop(false);
      renderLayout();
      await user.click(screen.getByRole('button', { name: '展開時間軸' }));

      act(() =>
        dndContext.onDragStart?.({
          active: { id: 90 },
        } as unknown as DragStartEvent),
      );

      expect(getTimelineDrawer()).toHaveClass(COLLAPSED_CLASS);
    });
  });

  describe('on a desktop screen', () => {
    it('never treats the panel as collapsed', () => {
      mockDesktop(true);
      renderLayout();

      expect(getPanel()).not.toHaveAttribute('inert');
      expect(screen.getByText('drop-disabled-false')).toBeInTheDocument();
    });

    it('shows the unscheduled label tab and the timeline tab in one tab strip', () => {
      mockDesktop(true);
      renderLayout();

      const unscheduledTab = screen.getByRole('button', { name: '景點' });
      const timelineTab = screen.getByRole('button', {
        name: '展開時間軸',
      });
      expect(unscheduledTab).not.toHaveAttribute('aria-expanded');
      expect(screen.getByText('tab-always-open-true')).toBeInTheDocument();
      // The strip holding both tabs has no role or text to query by.
      // eslint-disable-next-line testing-library/no-node-access
      const strip = unscheduledTab.parentElement;
      // The tab's touch area has no role or text to query by.
      // eslint-disable-next-line testing-library/no-node-access
      expect(getTabArea(timelineTab).parentElement).toBe(strip);
      expect(strip).toHaveClass('lg:col-start-2', 'lg:row-start-1', 'flex-col');
      expect(strip).not.toContainElement(getPanel());
    });

    it('sizes the tabs to their content in the strip', () => {
      mockDesktop(true);
      renderLayout();

      expect(screen.getByRole('button', { name: '景點' })).toHaveAttribute(
        'data-classname',
        'h-auto',
      );
      expect(
        getTabArea(screen.getByRole('button', { name: '展開時間軸' })),
      ).toHaveClass('h-auto');
    });

    it.each([
      {
        description: 'the unscheduled tab never shows chevrons',
        steps: [],
        tab: '景點',
        expected: null,
      },
      {
        description:
          'the timeline tab shows none while it only switches the view',
        steps: [],
        tab: '展開時間軸',
        expected: null,
      },
      {
        description:
          'the timeline tab points right when it can expand to full screen',
        steps: ['展開時間軸'],
        tab: '全螢幕展開時間軸',
        expected: 'right',
      },
      {
        description: 'the timeline tab points left when it can collapse',
        steps: ['展開時間軸', '全螢幕展開時間軸'],
        tab: '收合時間軸',
        expected: 'left',
      },
    ])('chevrons: $description', async ({ steps, tab, expected }) => {
      const user = userEvent.setup();
      mockDesktop(true);
      renderLayout();
      for (const name of steps) {
        await user.click(screen.getByRole('button', { name }));
      }

      expect(shownChevron(screen.getByRole('button', { name: tab }))).toBe(
        expected,
      );
    });

    it('starts with the timeline not rendered and its tab in the tab strip', () => {
      mockDesktop(true);
      renderLayout();

      const tab = screen.getByRole('button', { name: '展開時間軸' });
      expect(tab).toHaveAttribute('aria-expanded', 'false');
      expect(tab).toHaveAttribute('aria-controls', 'timeline-panel');
      // The panel is only identifiable by its id.
      // eslint-disable-next-line testing-library/no-node-access
      expect(document.getElementById('timeline-panel')).not.toBeInTheDocument();
    });

    it('resizes the same timeline panel instead of remounting it', async () => {
      const user = userEvent.setup();
      mockDesktop(true);
      renderLayout();

      await user.click(screen.getByRole('button', { name: '展開時間軸' }));
      const frame = getTimelineDrawer();
      expect(frame).toHaveClass('inset-y-6');
      expect(frame).not.toHaveClass('w-full');

      await user.click(
        screen.getByRole('button', { name: '全螢幕展開時間軸' }),
      );
      expect(getTimelineDrawer()).toBe(frame);
      expect(frame).toHaveClass('inset-y-6', 'w-full');

      await user.click(screen.getByRole('button', { name: '收合時間軸' }));
      expect(getTimelineDrawer()).toBe(frame);
      expect(frame).toHaveClass('inset-y-6');
      expect(frame).not.toHaveClass('w-full');
    });

    it.each([
      { description: 'nothing is clicked', steps: [], expected: 'default' },
      {
        description: 'the timeline tab is clicked once',
        steps: ['展開時間軸'],
        expected: 'column',
      },
      {
        description: 'the timeline tab is clicked twice',
        steps: ['展開時間軸', '全螢幕展開時間軸'],
        expected: 'overlay',
      },
      {
        description: 'the timeline tab is clicked three times',
        steps: ['展開時間軸', '全螢幕展開時間軸', '收合時間軸'],
        expected: 'column',
      },
      {
        description:
          'the unscheduled tab is clicked while the timeline is a column',
        steps: ['展開時間軸', '展開景點'],
        expected: 'default',
      },
    ] as const)(
      'shows the $expected view when $description',
      async ({ steps, expected }) => {
        const user = userEvent.setup();
        mockDesktop(true);
        renderLayout();

        for (const name of steps) {
          await user.click(screen.getByRole('button', { name }));
        }

        expectDesktopView(expected);
      },
    );

    it('offers the matching tab at each step of the timeline cycle', async () => {
      const user = userEvent.setup();
      mockDesktop(true);
      renderLayout();

      await user.click(screen.getByRole('button', { name: '展開時間軸' }));

      const columnTab = screen.getByRole('button', {
        name: '全螢幕展開時間軸',
      });
      expect(columnTab).toHaveAttribute('aria-controls', 'timeline-panel');
      expect(getTimelineDrawer()).not.toContainElement(columnTab);

      await user.click(columnTab);

      const closeTab = screen.getByRole('button', { name: '收合時間軸' });
      expect(closeTab).toHaveAttribute('aria-expanded', 'true');
      expect(getTimelineDrawer()).toContainElement(closeTab);
      expect(
        screen.queryByRole('button', { name: '全螢幕展開時間軸' }),
      ).not.toBeInTheDocument();
    });

    it('turns the unscheduled tab into a toggle while the timeline is shown', async () => {
      const user = userEvent.setup();
      mockDesktop(true);
      renderLayout();
      expect(screen.getByText('tab-always-open-true')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '展開時間軸' }));

      expect(screen.getByText('tab-always-open-false')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: '展開景點' }),
      ).toBeInTheDocument();
    });

    it.each([
      { description: 'as a column', steps: ['展開時間軸'] },
      {
        description: 'expanded over the planner',
        steps: ['展開時間軸', '全螢幕展開時間軸'],
      },
    ])(
      'closes the timeline when a drag starts $description and starts over as a column',
      async ({ steps }) => {
        const user = userEvent.setup();
        mockDesktop(true);
        renderLayout();
        for (const name of steps) {
          await user.click(screen.getByRole('button', { name }));
        }

        act(() =>
          dndContext.onDragStart?.({
            active: { id: 90 },
          } as unknown as DragStartEvent),
        );

        expectDesktopView('default');

        await user.click(screen.getByRole('button', { name: '展開時間軸' }));

        expectDesktopView('column');
      },
    );

    it('shows the map of the selected day in the column, then expanded', async () => {
      const user = userEvent.setup();
      mockDesktop(true);
      const { props } = renderLayout();

      await user.click(screen.getByRole('button', { name: '展開地圖' }));

      expect(screen.getByText(/^map-trip-7-day-1-/)).toHaveTextContent(
        'map-trip-7-day-1-unscheduled-1',
      );
      expect(getPanel()).toHaveAttribute('inert');
      expect(getPanel()).toHaveClass('lg:hidden');
      await user.click(screen.getByText('select-map-day'));
      expect(props.onSelectDay).toHaveBeenCalledWith(2);

      await user.click(screen.getByRole('button', { name: '全螢幕展開地圖' }));

      expect(screen.getByRole('button', { name: '收合地圖' })).toHaveAttribute(
        'aria-controls',
        'map-panel',
      );
    });

    it('swaps between the timeline and the map in the column', async () => {
      const user = userEvent.setup();
      mockDesktop(true);
      renderLayout();

      await user.click(screen.getByRole('button', { name: '展開時間軸' }));
      await user.click(screen.getByRole('button', { name: '展開地圖' }));

      expect(screen.getByText(/^map-trip-/)).toBeInTheDocument();
      expect(screen.queryByText(/^timeline-days-/)).not.toBeInTheDocument();
    });

    it('closes the map when a drag starts', async () => {
      const user = userEvent.setup();
      mockDesktop(true);
      renderLayout();
      await user.click(screen.getByRole('button', { name: '展開地圖' }));

      act(() =>
        dndContext.onDragStart?.({
          active: { id: 90 },
        } as unknown as DragStartEvent),
      );

      expect(screen.queryByText(/^map-trip-/)).not.toBeInTheDocument();
    });

    it('renders the side tabs only on a desktop screen', () => {
      mockDesktop(false);
      renderLayout();

      expect(screen.queryByText(/^tab-always-open-/)).not.toBeInTheDocument();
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

  describe('resting on a tab while dragging', () => {
    const over = (id: string) =>
      ({ active: { id: 10 }, over: { id } }) as unknown as DragOverEvent;

    afterEach(() => {
      vi.useRealTimers();
    });

    function dragOverAndWait(id: string) {
      act(() => dndContext.onDragOver?.(over(id)));
      act(() => vi.advanceTimersByTime(HOVER_OPEN_DELAY_MS));
    }

    it('switches to the day of a day tab', () => {
      vi.useFakeTimers();
      const { props } = renderLayout();

      dragOverAndWait('day-tab-2');

      expect(props.onSelectDay).toHaveBeenCalledWith(2);
    });

    it('opens and then closes the unscheduled drawer on a small screen', () => {
      vi.useFakeTimers();
      mockDesktop(false);
      renderLayout();

      dragOverAndWait('unscheduled-tab');
      expect(getDrawer()).toHaveClass('translate-x-0');

      act(() => dndContext.onDragOver?.(over('day-1')));
      dragOverAndWait('unscheduled-tab');
      expect(getDrawer()).toHaveClass(COLLAPSED_CLASS);
    });

    it.each([
      {
        name: 'the drag ends',
        finish: () => dndContext.onDragEnd?.({} as DragEndEvent),
      },
      {
        name: 'the drag is cancelled',
        finish: () => dndContext.onDragCancel?.(),
      },
    ])('does nothing once $name', ({ finish }) => {
      vi.useFakeTimers();
      const { props } = renderLayout();
      act(() => dndContext.onDragOver?.(over('day-tab-2')));

      act(() => finish());
      act(() => vi.advanceTimersByTime(HOVER_OPEN_DELAY_MS));

      expect(props.onSelectDay).not.toHaveBeenCalled();
    });
  });

  describe('drop highlight', () => {
    const overEvent = (activeId: number, overId: string | number) =>
      ({
        active: { id: activeId },
        over: { id: overId },
      }) as unknown as DragOverEvent;
    const expectHighlighted = (on: boolean) => {
      const panel = expect(getPanel());
      (on ? panel : panel.not).toHaveClass('lg:border-primary');
      expect(screen.queryByText('tab-highlighted-true') !== null).toBe(on);
    };

    it.each([
      { name: 'the panel', overId: 'unscheduled' },
      { name: 'the tab', overId: 'unscheduled-tab' },
      { name: 'an unscheduled card', overId: 90 },
    ])('outlines the panel and its tab together over $name', ({ overId }) => {
      mockDesktop(true);
      renderLayout();
      expectHighlighted(false);

      act(() => dndContext.onDragOver?.(overEvent(10, overId)));

      expectHighlighted(true);
    });

    it('does not frame it over a day or for an unscheduled card itself', () => {
      mockDesktop(true);
      renderLayout();

      act(() => dndContext.onDragOver?.(overEvent(10, 'day-0')));
      expectHighlighted(false);

      act(() => dndContext.onDragOver?.(overEvent(90, 'unscheduled')));
      expectHighlighted(false);
    });

    it.each([
      {
        name: 'the drag ends',
        finish: () => dndContext.onDragEnd?.({} as DragEndEvent),
      },
      {
        name: 'the drag is cancelled',
        finish: () => dndContext.onDragCancel?.(),
      },
    ])('removes the frame when $name', ({ finish }) => {
      mockDesktop(true);
      renderLayout();
      act(() => dndContext.onDragOver?.(overEvent(10, 'unscheduled')));
      expectHighlighted(true);

      act(() => finish());

      expectHighlighted(false);
    });

    it('forwards the drag end to the handler it was given', () => {
      mockDesktop(true);
      const { props } = renderLayout();
      const event = { active: { id: 10 } } as unknown as DragEndEvent;

      act(() => dndContext.onDragEnd?.(event));

      expect(props.onDragEnd).toHaveBeenCalledWith(event);
    });

    it('forwards drag over and cancel to the handlers it was given', () => {
      mockDesktop(true);
      const { props } = renderLayout();
      const event = overEvent(10, 'unscheduled');

      act(() => dndContext.onDragOver?.(event));
      act(() => dndContext.onDragCancel?.());

      expect(props.onDragOver).toHaveBeenCalledWith(event);
      expect(props.onDragCancel).toHaveBeenCalled();
    });

    it('rings the drawer instead on a small screen', () => {
      mockDesktop(false);
      renderLayout();

      act(() => dndContext.onDragOver?.(overEvent(10, 'unscheduled')));

      expect(getPanel()).toHaveClass('max-lg:ring-1', 'max-lg:ring-primary');
    });

    it.each([
      { name: 'the day list', active: 90, over: 'day-1', expected: true },
      { name: 'another day list', active: 90, over: 'day-0', expected: false },
      {
        name: 'the unscheduled panel',
        active: 90,
        over: 'unscheduled',
        expected: false,
      },
    ])('frames the shown day only over $name', ({ active, over, expected }) => {
      mockDesktop(true);
      renderLayout();
      expect(
        screen.getByText('day-drop-highlighted-false'),
      ).toBeInTheDocument();

      act(() => dndContext.onDragOver?.(overEvent(active, over)));

      expect(screen.queryByText('day-drop-highlighted-true') !== null).toBe(
        expected,
      );
    });

    it('stops framing the day when the drag ends', () => {
      mockDesktop(true);
      renderLayout();
      act(() => dndContext.onDragOver?.(overEvent(90, 'day-1')));
      expect(screen.getByText('day-drop-highlighted-true')).toBeInTheDocument();

      act(() => dndContext.onDragEnd?.({} as DragEndEvent));

      expect(
        screen.getByText('day-drop-highlighted-false'),
      ).toBeInTheDocument();
    });
  });
});
