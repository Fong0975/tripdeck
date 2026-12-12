import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import TripFormFields from './TripFormFields';

const EMPTY_VALUES = {
  title: '',
  destination: '',
  startDate: '',
  endDate: '',
  description: '',
};

describe('TripFormFields', () => {
  it.each([
    { label: '旅程名稱 *', name: 'title' },
    { label: '目的地', name: 'destination' },
    { label: '開始日期 *', name: 'startDate' },
    { label: '結束日期 *', name: 'endDate' },
    { label: '備註', name: 'description' },
  ])('names the $name field "$label"', ({ label, name }) => {
    render(<TripFormFields values={EMPTY_VALUES} onChange={vi.fn()} />);

    expect(screen.getByLabelText(label)).toHaveAttribute('name', name);
  });
});
