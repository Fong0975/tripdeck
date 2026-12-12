import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import FormField from './FormField';

describe('FormField', () => {
  it('names each control with its own label', () => {
    render(
      <>
        <FormField label='名稱'>{id => <input id={id} />}</FormField>
        <FormField label='地點'>{id => <textarea id={id} />}</FormField>
      </>,
    );

    expect(screen.getByLabelText('名稱').tagName).toBe('INPUT');
    expect(screen.getByLabelText('地點').tagName).toBe('TEXTAREA');
  });
});
