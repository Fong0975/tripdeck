import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import LeadingDivider from './LeadingDivider';

describe('LeadingDivider', () => {
  it('renders a decorative one-pixel vertical rule', () => {
    const { container } = render(<LeadingDivider />);

    // The divider is a decorative aria-hidden span with no role or text.
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    const divider = container.querySelector('span');
    expect(divider).toHaveAttribute('aria-hidden', 'true');
    expect(divider).toHaveClass('w-px', 'absolute');
  });
});
