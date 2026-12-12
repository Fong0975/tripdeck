import { DndContext } from '@dnd-kit/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AttractionCategoriesContext } from '@/components/AttractionCategories/AttractionCategoriesContext';
import { makeAttraction } from '@/test-utils/fixtures';
import type { Attraction } from '@/types';

import UnscheduledPanel from './index';

// Records the arguments the panel passes to the dnd-kit hooks/components so
// `dropDisabled` can be asserted without simulating a drag.
const dnd = vi.hoisted(() => ({
  useDroppable: vi.fn(),
  sortableDisabled: vi.fn(),
}));

vi.mock('@dnd-kit/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    useDroppable: (args: Parameters<typeof actual.useDroppable>[0]) => {
      dnd.useDroppable(args);
      return actual.useDroppable(args);
    },
  };
});

vi.mock('@dnd-kit/sortable', async importOriginal => {
  const actual = await importOriginal<typeof import('@dnd-kit/sortable')>();
  return {
    ...actual,
    SortableContext: (props: Parameters<typeof actual.SortableContext>[0]) => {
      dnd.sortableDisabled(props.disabled);
      return actual.SortableContext(props);
    },
  };
});

vi.mock('../AttractionCard', () => ({
  default: (props: {
    attraction: Attraction;
    onEdit: (a: Attraction) => void;
    onDelete: (id: number) => void;
    onDuplicate: (a: Attraction) => void;
    collapsible?: boolean;
    compact?: boolean;
  }) => {
    const { attraction, onEdit, onDelete, onDuplicate, collapsible, compact } =
      props;
    return (
      <div>
        <span>attraction-{attraction.id}</span>
        <span>
          collapsible-{attraction.id}-{String(Boolean(collapsible))}
        </span>
        <span>
          compact-{attraction.id}-{String(Boolean(compact))}
        </span>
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

function setup(
  attractions: Attraction[],
  extraProps: Partial<Parameters<typeof UnscheduledPanel>[0]> = {},
) {
  const callbacks = {
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onDuplicate: vi.fn(),
  };
  render(
    <DndContext>
      <UnscheduledPanel
        attractions={attractions}
        {...callbacks}
        {...extraProps}
      />
    </DndContext>,
  );
  return callbacks;
}

describe('UnscheduledPanel', () => {
  it.each([
    { name: 'omitted', extra: {}, expected: false },
    { name: 'false', extra: { compactCards: false }, expected: false },
    { name: 'true', extra: { compactCards: true }, expected: true },
  ])(
    'passes compact=$expected to every card when compactCards is $name',
    ({ extra, expected }) => {
      setup([makeAttraction({ id: 1 }), makeAttraction({ id: 2 })], extra);

      [1, 2].forEach(id =>
        expect(
          screen.getByText(`compact-${id}-${expected}`),
        ).toBeInTheDocument(),
      );
    },
  );

  it.each([
    { count: 0, showsEmpty: true },
    { count: 1, showsEmpty: false },
    { count: 3, showsEmpty: false },
  ])(
    'with $count attractions shows the count and empty state=$showsEmpty',
    ({ count, showsEmpty }) => {
      const attractions = Array.from({ length: count }, (_, i) =>
        makeAttraction({ id: i + 1 }),
      );

      setup(attractions);

      expect(
        screen.getByRole('region', { name: '未排程景點' }),
      ).toHaveTextContent(`未排程景點${count}`);
      expect(screen.queryByText(/尚無未排程景點/) !== null).toBe(showsEmpty);
      attractions.forEach(a =>
        expect(screen.getByText(`attraction-${a.id}`)).toBeInTheDocument(),
      );
    },
  );

  it('renders every card in collapsible mode', () => {
    setup([makeAttraction({ id: 1 }), makeAttraction({ id: 2 })]);

    expect(screen.getByText('collapsible-1-true')).toBeInTheDocument();
    expect(screen.getByText('collapsible-2-true')).toBeInTheDocument();
  });

  it('calls onAdd when the add button is clicked', async () => {
    const user = userEvent.setup();
    const callbacks = setup([]);

    await user.click(screen.getByRole('button', { name: '新增景點' }));

    expect(callbacks.onAdd).toHaveBeenCalledTimes(1);
  });

  it('forwards card callbacks with the attraction', async () => {
    const user = userEvent.setup();
    const attraction = makeAttraction({ id: 4 });
    const callbacks = setup([attraction]);

    await user.click(screen.getByText('edit-4'));
    await user.click(screen.getByText('delete-4'));
    await user.click(screen.getByText('duplicate-4'));

    expect(callbacks.onEdit).toHaveBeenCalledWith(attraction);
    expect(callbacks.onDelete).toHaveBeenCalledWith(4);
    expect(callbacks.onDuplicate).toHaveBeenCalledWith(attraction);
  });

  it.each([
    { name: 'by default', props: {}, disabled: false },
    {
      name: 'when dropDisabled is false',
      props: { dropDisabled: false },
      disabled: false,
    },
    {
      name: 'when dropDisabled is true',
      props: { dropDisabled: true },
      disabled: true,
    },
  ])('accepts drops $name: disabled=$disabled', ({ props, disabled }) => {
    dnd.useDroppable.mockClear();
    dnd.sortableDisabled.mockClear();

    setup([makeAttraction({ id: 1 })], props);

    expect(dnd.useDroppable).toHaveBeenCalledWith({
      id: 'unscheduled',
      disabled,
    });
    expect(dnd.sortableDisabled).toHaveBeenCalledWith({ droppable: disabled });
  });
});

describe('UnscheduledPanel with categories', () => {
  const value = {
    categories: [{ id: 1, name: '餐廳', emoji: '🍜', sortOrder: 0 }],
    reload: vi.fn(),
  };
  const attractions = [
    makeAttraction({ id: 1 }),
    makeAttraction({ id: 2, categoryId: 1 }),
  ];

  function renderGrouped(activeAttractionId: number | null = null) {
    const panel = (activeId: number | null) => (
      <AttractionCategoriesContext.Provider value={value}>
        <DndContext>
          <UnscheduledPanel
            attractions={attractions}
            activeAttractionId={activeId}
            onAdd={vi.fn()}
            onEdit={vi.fn()}
            onDelete={vi.fn()}
            onDuplicate={vi.fn()}
          />
        </DndContext>
      </AttractionCategoriesContext.Provider>
    );
    const view = render(panel(activeAttractionId));
    return {
      drag: (activeId: number | null) => view.rerender(panel(activeId)),
    };
  }

  it('lists each category group with the uncategorized one last', () => {
    renderGrouped();

    expect(
      screen.getAllByRole('group').map(g => g.getAttribute('aria-label')),
    ).toEqual(['餐廳', '未分類']);
  });

  it('collapses a group, reopening it while its card is dragged', async () => {
    const user = userEvent.setup();
    const { drag } = renderGrouped();

    await user.click(screen.getByRole('button', { name: /餐廳/ }));
    expect(screen.queryByText('attraction-2')).not.toBeInTheDocument();
    expect(screen.getByText('attraction-1')).toBeInTheDocument();

    drag(2);
    expect(screen.getByText('attraction-2')).toBeInTheDocument();
  });
});
