import { useId, type ReactNode } from 'react';

import { LABEL_CLS } from './formStyles';

interface Props {
  label: ReactNode;
  /** Renders the control, which must take `id` so the label names it. */
  children: (id: string) => ReactNode;
  className?: string;
}

/** A form control with its label bound to it. */
export default function FormField({ label, children, className }: Props) {
  const id = useId();

  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL_CLS}>
        {label}
      </label>
      {children(id)}
    </div>
  );
}
