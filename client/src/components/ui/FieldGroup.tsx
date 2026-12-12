import { useId, type ReactNode } from 'react';

import { LABEL_CLS } from './formStyles';

interface Props {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * A labelled group, for a label that names several controls (or a composite
 * widget) rather than a single control; use `FormField` for the latter.
 */
export default function FieldGroup({ label, children, className }: Props) {
  const id = useId();

  return (
    <div role='group' aria-labelledby={id} className={className}>
      <span id={id} className={LABEL_CLS}>
        {label}
      </span>
      {children}
    </div>
  );
}
