import type { AttractionCategory } from '@tripdeck/shared';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface Props {
  /** Null for the uncategorized group. */
  category: AttractionCategory | null;
  count: number;
  /** Shows the content even when collapsed, e.g. while dragging one of it. */
  forceOpen: boolean;
  children: ReactNode;
}

/** A collapsible section of the unscheduled list holding one category. */
export default function CategoryGroup({
  category,
  count,
  forceOpen,
  children,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const open = forceOpen || !collapsed;
  const name = category?.name ?? '未分類';
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <div role='group' aria-label={name} className='flex flex-col gap-2'>
      <button
        type='button'
        aria-expanded={open}
        onClick={() => setCollapsed(open)}
        className='flex items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground pointer-coarse:min-h-10'
      >
        <Chevron size={14} aria-hidden />
        {category && <span aria-hidden>{category.emoji}</span>}
        {name}
        <span className='text-xs font-normal'>{count}</span>
      </button>
      {open && children}
    </div>
  );
}
