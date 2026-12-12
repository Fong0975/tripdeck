import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { setupUser } from '@/test-utils/render';

import LocationEditor from './LocationEditor';

function Harness({ onChange }: { onChange: (names: string[]) => void }) {
  const [names, setNames] = useState(['Tokyo', 'Osaka']);
  return (
    <LocationEditor
      names={names}
      onChange={next => {
        setNames(next);
        onChange(next);
      }}
    />
  );
}

type User = ReturnType<typeof setupUser>;

const add = (user: User) =>
  user.click(screen.getByRole('button', { name: '地區' }));
const rename = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Tokyo' }));
const input = () => screen.getByRole('textbox', { name: '地區名稱' });

describe('LocationEditor', () => {
  it.each<{
    name: string;
    edit: (user: User) => Promise<void>;
    expected: string[];
  }>([
    {
      name: 'adds a trimmed name on Enter',
      edit: async user => {
        await add(user);
        await user.type(input(), '  Kyoto  {Enter}');
      },
      expected: ['Tokyo', 'Osaka', 'Kyoto'],
    },
    {
      name: 'adds a name on blur',
      edit: async user => {
        await add(user);
        await user.type(input(), 'Kyoto');
        await user.tab();
      },
      expected: ['Tokyo', 'Osaka', 'Kyoto'],
    },
    {
      name: 'renames a location',
      edit: async user => {
        await rename(user);
        await user.clear(input());
        await user.type(input(), 'Kyoto{Enter}');
      },
      expected: ['Kyoto', 'Osaka'],
    },
    {
      name: 'removes a location',
      edit: async user => {
        await user.click(
          screen.getByRole('button', { name: '刪除地區 Tokyo' }),
        );
      },
      expected: ['Osaka'],
    },
  ])('$name', async ({ edit, expected }) => {
    const onChange = vi.fn();
    const user = setupUser();
    render(<Harness onChange={onChange} />);

    await edit(user);

    expect(onChange).toHaveBeenLastCalledWith(expected);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([
    { name: 'a blank name', keys: '   {Enter}' },
    { name: 'Escape', keys: 'Kyoto{Escape}' },
  ])('changes nothing for $name', async ({ keys }) => {
    const onChange = vi.fn();
    const user = setupUser();
    render(<Harness onChange={onChange} />);

    await add(user);
    await user.type(input(), keys);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
