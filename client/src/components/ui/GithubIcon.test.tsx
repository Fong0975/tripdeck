import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import GithubIcon from './GithubIcon';

describe('GithubIcon', () => {
  it.each([
    { description: 'default size', props: {}, size: '24' },
    { description: 'custom size', props: { size: 14 }, size: '14' },
  ])('renders an svg with the $description', ({ props, size }) => {
    render(<GithubIcon {...props} />);

    const icon = screen.getByTestId('github-icon');
    expect(icon).toHaveAttribute('width', size);
    expect(icon).toHaveAttribute('height', size);
  });

  it('is hidden from assistive technology', () => {
    render(<GithubIcon />);

    expect(screen.getByTestId('github-icon')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('applies the given className', () => {
    render(<GithubIcon className='text-red-500' />);

    expect(screen.getByTestId('github-icon')).toHaveClass('text-red-500');
  });
});
