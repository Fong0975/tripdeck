import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { imageUrl } from '@/api/images';
import { makeImage, makeTrip } from '@/test-utils/fixtures';
import type { Trip } from '@/types';

import TripCard from './TripCard';

function renderCard(trip: Trip, onDelete = vi.fn(), onEdit = vi.fn()) {
  return render(
    <MemoryRouter>
      <Routes>
        <Route
          path='/'
          element={<TripCard trip={trip} onDelete={onDelete} onEdit={onEdit} />}
        />
        <Route path='/trip/:id' element={<p>trip detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('TripCard', () => {
  it.each([
    {
      name: 'a click',
      open: (user: UserEvent) =>
        user.click(screen.getByRole('link', { name: 'Tokyo Trip' })),
    },
    {
      name: 'the keyboard',
      open: async (user: UserEvent) => {
        await user.tab();
        await user.keyboard('{Enter}');
      },
    },
  ])('opens the trip detail page with $name', async ({ open }) => {
    const user = userEvent.setup();
    renderCard(makeTrip({ id: 42, title: 'Tokyo Trip' }));

    await open(user);

    expect(screen.getByText('trip detail')).toBeInTheDocument();
  });

  it.each([
    { description: 'destination is set', destination: 'Japan' },
    { description: 'destination is not set', destination: null },
  ])(
    'renders the destination row only when $description',
    ({ destination }) => {
      renderCard(makeTrip({ destination }));

      if (destination) {
        expect(screen.getByText(destination)).toBeInTheDocument();
      } else {
        expect(screen.queryByText('Japan')).not.toBeInTheDocument();
      }
    },
  );

  it.each([
    { description: 'description is set', description_: 'A relaxing trip' },
    { description: 'description is not set', description_: null },
  ])(
    'renders the description paragraph only when $description',
    ({ description_ }) => {
      renderCard(makeTrip({ description: description_ }));

      if (description_) {
        expect(screen.getByText(description_)).toBeInTheDocument();
      } else {
        expect(screen.queryByText('A relaxing trip')).not.toBeInTheDocument();
      }
    },
  );

  it.each([
    { name: 'the first image when automatic', cover: 'auto', file: 'a.jpg' },
    { name: 'the chosen image', cover: 2, file: 'b.jpg' },
    { name: 'a random photo when asked to', cover: 'random', file: null },
  ] as const)('shows $name as cover', ({ cover, file }) => {
    const images = [
      makeImage({ id: 1, filename: 'a.jpg' }),
      makeImage({ id: 2, filename: 'b.jpg' }),
    ];
    renderCard(makeTrip({ id: 3, images, cover }));

    // The cover is decorative, so it has no role to query by.
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.querySelector('img')).toHaveAttribute(
      'src',
      file ? imageUrl(file) : expect.stringContaining('picsum.photos'),
    );
  });

  it('opens a confirmation dialog on click without deleting', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();
    renderCard(makeTrip({ title: 'Tokyo Trip' }), onDelete);

    await user.click(screen.getByTitle('刪除旅程'));

    expect(onDelete).not.toHaveBeenCalled();
    expect(
      screen.getByText('確定要刪除「Tokyo Trip」嗎？'),
    ).toBeInTheDocument();
  });

  it('deletes when the dialog is confirmed, without navigating', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();
    renderCard(makeTrip({ id: 7 }), onDelete);

    await user.click(screen.getByTitle('刪除旅程'));
    await user.click(screen.getByText('刪除', { selector: 'button' }));

    expect(onDelete).toHaveBeenCalledWith(7);
    expect(screen.queryByText('trip detail')).not.toBeInTheDocument();
  });

  it('does not delete when the dialog is cancelled, without navigating', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();
    renderCard(makeTrip(), onDelete);

    await user.click(screen.getByTitle('刪除旅程'));
    await user.click(screen.getByText('取消'));

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.queryByText('trip detail')).not.toBeInTheDocument();
  });

  it('calls onEdit with the trip when the edit button is clicked, without navigating', async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    const trip = makeTrip({ id: 9 });
    renderCard(trip, vi.fn(), onEdit);

    await user.click(screen.getByTitle('編輯旅程'));

    expect(onEdit).toHaveBeenCalledWith(trip);
    expect(screen.queryByText('trip detail')).not.toBeInTheDocument();
  });
});
