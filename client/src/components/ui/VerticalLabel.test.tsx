import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import VerticalLabel from './VerticalLabel';

describe('VerticalLabel', () => {
  it.each([
    { label: '行程時間軸', chars: ['行', '程', '時', '間', '軸'] },
    { label: '未排程景點', chars: ['未', '排', '程', '景', '點'] },
    { label: 'A', chars: ['A'] },
  ])('stacks "$label" one character per line', ({ label, chars }) => {
    const { container } = render(<VerticalLabel>{label}</VerticalLabel>);

    expect(
      screen.getByText(label, { selector: '.sr-only' }),
    ).toBeInTheDocument();
    // The stacked characters are aria-hidden spans with no role or text of the whole label.
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const stacked = container.querySelectorAll('[aria-hidden] > span');
    expect(Array.from(stacked, node => node.textContent)).toEqual(chars);
  });
});
