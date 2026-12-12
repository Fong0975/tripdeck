import { FIELD_LIMITS } from '@tripdeck/shared';
import { MapPin, Plus, X } from 'lucide-react';
import { type KeyboardEvent, useState } from 'react';

import { CHIP_CLS } from '@/components/ui/chipStyles';

interface Props {
  /** Location names in display order. */
  names: string[];
  onChange: (names: string[]) => void;
}

const INPUT_CLS =
  'w-24 rounded-sm border border-primary bg-transparent px-1.5 py-0.5 text-center text-xs text-foreground focus:outline-hidden pointer-coarse:min-h-10';

/** The name being typed: `index` is null while adding a new one. */
interface Draft {
  index: number | null;
  value: string;
}

/**
 * Editable location tags: add, rename and remove names. Nothing is persisted
 * here; every change is reported through `onChange`. A typed name is committed
 * on Enter or blur, and discarded on Escape.
 */
export default function LocationEditor({ names, onChange }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null);

  const commit = () => {
    if (!draft) {
      return;
    }
    const name = draft.value.trim();
    if (name) {
      onChange(
        draft.index === null
          ? [...names, name]
          : names.map((old, i) => (i === draft.index ? name : old)),
      );
    }
    setDraft(null);
  };

  // Keeps Enter from submitting the surrounding form, and Escape from closing
  // the surrounding dialog.
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // Enter also confirms an IME composition, which must not commit.
      if (!e.nativeEvent.isComposing) {
        commit();
      }
    }
    if (e.key === 'Escape') {
      e.stopPropagation();
      setDraft(null);
    }
  };

  const input = (
    <input
      value={draft?.value ?? ''}
      onChange={e =>
        setDraft(prev => prev && { ...prev, value: e.target.value })
      }
      maxLength={FIELD_LIMITS.name}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      autoFocus
      aria-label='地區名稱'
      placeholder='地區名稱'
      className={INPUT_CLS}
    />
  );

  return (
    <div className='flex flex-wrap items-center gap-1.5'>
      {names.map((name, i) =>
        draft?.index === i ? (
          <span key={i}>{input}</span>
        ) : (
          <span key={i} className={CHIP_CLS}>
            <MapPin size={10} className='shrink-0' />
            <button
              type='button'
              onClick={() => setDraft({ index: i, value: name })}
              className='max-w-25 truncate transition-colors hover:text-foreground pointer-coarse:-my-0.5 pointer-coarse:min-h-10 pointer-coarse:min-w-10'
            >
              {name}
            </button>
            <button
              type='button'
              onClick={() => onChange(names.filter((_, j) => j !== i))}
              className='shrink-0 transition-colors hover:text-destructive pointer-coarse:-my-0.5 pointer-coarse:-mr-2 pointer-coarse:flex pointer-coarse:size-10 pointer-coarse:items-center pointer-coarse:justify-center'
              aria-label={`刪除地區 ${name}`}
            >
              <X size={10} />
            </button>
          </span>
        ),
      )}

      {draft && draft.index === null ? (
        input
      ) : (
        <button
          type='button'
          onClick={() => setDraft({ index: null, value: '' })}
          className='flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:text-primary pointer-coarse:min-h-10 pointer-coarse:px-3'
        >
          <Plus size={10} />
          地區
        </button>
      )}
    </div>
  );
}
