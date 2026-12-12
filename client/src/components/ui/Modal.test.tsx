import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Modal from './Modal';

describe('Modal', () => {
  it('renders the title and children', () => {
    render(
      <Modal title='My Title' onClose={vi.fn()}>
        <p>panel content</p>
      </Modal>,
    );

    expect(screen.getByText('My Title')).toBeInTheDocument();
    expect(screen.getByText('panel content')).toBeInTheDocument();
  });

  it.each([
    { description: 'a string title', title: 'My Title' },
    { description: 'a node title', title: <span>Node Title</span> },
  ])('exposes a modal dialog named by $description', ({ title }) => {
    render(
      <Modal title={title} onClose={vi.fn()}>
        <p>content</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleName(/Title/);
  });

  it('labels the close button as 關閉', () => {
    render(
      <Modal title='Title' onClose={vi.fn()}>
        <p>content</p>
      </Modal>,
    );

    expect(screen.getByRole('button', { name: '關閉' })).toBeInTheDocument();
  });

  it('calls onClose when the overlay is clicked', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal title='Title' onClose={onClose}>
        <p>content</p>
      </Modal>,
    );

    // The overlay backdrop is a bare decorative div with no accessible
    // role/name/text, so there is no query-by-user-facing-content option.
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    fireEvent.click(container.querySelector('.backdrop-blur-xs')!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when the close button is clicked', () => {
    const onClose = vi.fn();
    render(
      <Modal title='Title' onClose={onClose}>
        <p>content</p>
      </Modal>,
    );

    fireEvent.click(screen.getByRole('button'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Escape is pressed', () => {
    const onClose = vi.fn();
    render(
      <Modal title='Title' onClose={onClose}>
        <p>content</p>
      </Modal>,
    );

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls the latest onClose on Escape after a rerender', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <Modal title='Title' onClose={first}>
        <p>content</p>
      </Modal>,
    );
    rerender(
      <Modal title='Title' onClose={second}>
        <p>content</p>
      </Modal>,
    );

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      description: 'no maxWidth is given',
      maxWidth: undefined,
      expected: 'max-w-md',
    },
    {
      description: 'a custom maxWidth is given',
      maxWidth: 'max-w-lg',
      expected: 'max-w-lg',
    },
  ])('applies $expected when $description', ({ maxWidth, expected }) => {
    const { container } = render(
      <Modal title='Title' onClose={vi.fn()} maxWidth={maxWidth}>
        <p>content</p>
      </Modal>,
    );

    // The panel's maxWidth class is an implementation detail with no
    // accessible query surface, so it must be read via its own class name.
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    const panel = container.querySelector('.shadow-2xl');
    expect(panel).toHaveClass(expected);
  });

  it('caps the panel height and scrolls only the body', () => {
    render(
      <Modal title='Title' onClose={vi.fn()}>
        <p>content</p>
      </Modal>,
    );

    // Height and overflow are layout-only, with no accessible query surface.
    /* eslint-disable testing-library/no-node-access */
    const body = screen.getByText('content').parentElement;
    expect(body).toHaveClass('overflow-y-auto');
    expect(body).not.toContainElement(screen.getByRole('heading'));
    expect(screen.getByRole('dialog')).toHaveClass('max-h-[90dvh]');
    /* eslint-enable testing-library/no-node-access */
  });
});
