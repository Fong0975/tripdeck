import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import EditableItemRow from './EditableItemRow';
import type { EditItem, EditSpec } from './types';

function makeItem(overrides: Partial<EditItem> = {}): EditItem {
  return {
    id: 1,
    name: 'Item A',
    quantity: null,
    notes: null,
    storage_location: null,
    specs: [],
    ...overrides,
  };
}

function makeSpec(overrides: Partial<EditSpec> = {}): EditSpec {
  return { id: 10, name: 'Spec A', storage_location: null, ...overrides };
}

/** Opens the item's location picker. Only the item's own picker exists in a row without specs. */
async function openLocationPicker(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: '設定存放位置' }));
}

function renderRow(item: EditItem) {
  const onUpdateItem = vi.fn();
  const onDeleteItem = vi.fn();
  const onUpdateSpec = vi.fn();
  const onDeleteSpec = vi.fn();
  const onAddSpec = vi.fn();
  render(
    <EditableItemRow
      item={item}
      index={0}
      onUpdateItem={onUpdateItem}
      onDeleteItem={onDeleteItem}
      onUpdateSpec={onUpdateSpec}
      onDeleteSpec={onDeleteSpec}
      onAddSpec={onAddSpec}
    />,
  );
  return { onUpdateItem, onDeleteItem, onUpdateSpec, onDeleteSpec, onAddSpec };
}

describe('EditableItemRow', () => {
  it('renders the index and item name', () => {
    renderRow(makeItem());

    expect(screen.getByText('1.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Item A')).toBeInTheDocument();
  });

  it.each([
    { role: 'textbox', name: '項目名稱', value: 'Item A' },
    { role: 'spinbutton', name: '數量', value: 2 },
    { role: 'textbox', name: '補充說明', value: 'Note A' },
  ])('names the $name input', ({ role, name, value }) => {
    renderRow(makeItem({ quantity: 2, notes: 'Note A' }));

    expect(screen.getByRole(role, { name })).toHaveValue(value);
  });

  it('calls onUpdateItem with the new name when the name input changes', async () => {
    const user = userEvent.setup();
    const { onUpdateItem } = renderRow(makeItem({ name: '' }));

    await user.type(screen.getByPlaceholderText('項目名稱'), 'X');

    expect(onUpdateItem).toHaveBeenCalledWith(1, { name: 'X' });
  });

  // The input is fully controlled by the (static, un-rerendered) `item`
  // prop, so a per-keystroke `user.type()` would have React reset the DOM
  // value back to the original prop between keystrokes. A single
  // `fireEvent.change` sets the final value in one synchronous event.
  it.each([
    { description: 'a numeric value is entered', typed: '3', expected: 3 },
    { description: 'the field is cleared', typed: '', expected: null },
  ])(
    'calls onUpdateItem with quantity=$expected when $description',
    ({ typed, expected }) => {
      const { onUpdateItem } = renderRow(makeItem({ quantity: 1 }));
      const input = screen.getByPlaceholderText('數量');

      fireEvent.change(input, { target: { value: typed } });

      expect(onUpdateItem).toHaveBeenCalledWith(1, { quantity: expected });
    },
  );

  it.each([
    { description: 'text is entered', typed: 'X', expected: 'X' },
    { description: 'the field is cleared', typed: '', expected: null },
  ])(
    'calls onUpdateItem with notes=$expected when $description',
    ({ typed, expected }) => {
      const { onUpdateItem } = renderRow(makeItem({ notes: 'old' }));
      const input = screen.getByPlaceholderText('補充說明');

      fireEvent.change(input, { target: { value: typed } });

      expect(onUpdateItem).toHaveBeenCalledWith(1, { notes: expected });
    },
  );

  it('calls onUpdateItem with the toggled storage location', async () => {
    const user = userEvent.setup();
    const { onUpdateItem } = renderRow(makeItem());

    await openLocationPicker(user);
    await user.click(screen.getByLabelText('託運'));

    expect(onUpdateItem).toHaveBeenCalledWith(1, { storage_location: '託運' });
  });

  it.each([
    {
      description: 'two specs cover both locations',
      specs: [
        makeSpec({ id: 10, storage_location: '託運' }),
        makeSpec({ id: 11, storage_location: '隨身' }),
      ],
      badges: ['託運', '隨身'],
    },
    {
      description: 'a spec covers one location',
      specs: [makeSpec({ id: 10, storage_location: '隨身' })],
      badges: ['隨身'],
    },
    {
      description: 'a spec carries a name that is not a default label',
      specs: [makeSpec({ id: 10, storage_location: '手提,託運' })],
      badges: ['託運', '手提'],
    },
    {
      description: 'no spec has a location',
      specs: [makeSpec({ id: 10, storage_location: null })],
      badges: [],
    },
  ])(
    'shows the specs union read-only, without an item picker, when $description',
    ({ specs, badges }) => {
      renderRow(makeItem({ storage_location: null, specs }));

      const itemPart = screen.getByRole('group', { name: '項目存放位置' });
      for (const badge of badges) {
        expect(within(itemPart).getByText(badge)).toBeInTheDocument();
      }
      expect(
        within(itemPart).queryByRole('button', { name: '設定存放位置' }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('img', { name: '存放位置由規格決定' }),
      ).toHaveAttribute('title', '存放位置由規格決定');
    },
  );

  it('ignores a stale item location while specs exist', () => {
    renderRow(
      makeItem({
        storage_location: '託運,隨身',
        specs: [makeSpec({ storage_location: '隨身' })],
      }),
    );

    const itemPart = screen.getByRole('group', { name: '項目存放位置' });
    expect(within(itemPart).getByText('隨身')).toBeInTheDocument();
    expect(within(itemPart).queryByText('託運')).not.toBeInTheDocument();
  });

  it('keeps the item location editable and hides the hint without specs', async () => {
    const user = userEvent.setup();
    renderRow(makeItem({ storage_location: '託運', specs: [] }));

    await openLocationPicker(user);

    expect(screen.getByLabelText('託運')).toBeChecked();
    expect(screen.getByLabelText('隨身')).not.toBeChecked();
    expect(
      screen.queryByRole('img', { name: '存放位置由規格決定' }),
    ).not.toBeInTheDocument();
  });

  it('calls onDeleteItem when the delete button is clicked', async () => {
    const user = userEvent.setup();
    const { onDeleteItem } = renderRow(makeItem());

    await user.click(screen.getByLabelText('刪除項目'));

    expect(onDeleteItem).toHaveBeenCalledWith(1);
  });

  it('calls onAddSpec when the add-spec button is clicked', async () => {
    const user = userEvent.setup();
    const { onAddSpec } = renderRow(makeItem());

    await user.click(screen.getByText('新增規格'));

    expect(onAddSpec).toHaveBeenCalledWith(1);
  });

  it('forwards onUpdateSpec/onDeleteSpec with the item id for each rendered spec', async () => {
    const user = userEvent.setup();
    const { onDeleteSpec } = renderRow(
      makeItem({ specs: [makeSpec({ id: 10 })] }),
    );

    await user.click(screen.getByLabelText('刪除規格'));

    expect(onDeleteSpec).toHaveBeenCalledWith(1, 10);
  });

  it('calls onUpdateSpec with the item id and spec id when a spec field changes', () => {
    const { onUpdateSpec } = renderRow(
      makeItem({ specs: [makeSpec({ id: 10 })] }),
    );
    const input = screen.getByPlaceholderText('規格名稱');

    fireEvent.change(input, { target: { value: 'Changed Spec' } });

    expect(onUpdateSpec).toHaveBeenCalledWith(1, 10, { name: 'Changed Spec' });
  });
});

describe('EditableItemRow sorting and moving', () => {
  function renderWith(extra: Partial<ComponentProps<typeof EditableItemRow>>) {
    render(
      <EditableItemRow
        item={makeItem()}
        index={0}
        onUpdateItem={vi.fn()}
        onDeleteItem={vi.fn()}
        onUpdateSpec={vi.fn()}
        onDeleteSpec={vi.fn()}
        onAddSpec={vi.fn()}
        {...extra}
      />,
    );
  }

  it('renders the given drag handle next to the index', () => {
    renderWith({ dragHandle: <button>handle</button> });

    expect(screen.getByRole('button', { name: 'handle' })).toBeInTheDocument();
  });

  it('hides the move button without a move handler', () => {
    renderWith({});

    expect(
      screen.queryByRole('button', { name: '移動項目到其他分類' }),
    ).not.toBeInTheDocument();
  });

  it('passes the item to onMoveItem when the move button is clicked', async () => {
    const onMoveItem = vi.fn();
    const user = userEvent.setup();
    renderWith({ onMoveItem });

    await user.click(
      screen.getByRole('button', { name: '移動項目到其他分類' }),
    );

    expect(onMoveItem).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it('disables the move button when moveDisabled is set', () => {
    renderWith({ onMoveItem: vi.fn(), moveDisabled: true });

    expect(
      screen.getByRole('button', { name: '移動項目到其他分類' }),
    ).toBeDisabled();
  });
});
