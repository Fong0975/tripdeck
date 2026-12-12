import { FIELD_LIMITS } from '@tripdeck/shared';
import { useState } from 'react';

import Button from '@/components/ui/Button';
import { INPUT_CLS } from '@/components/ui/formStyles';
import { useSubmitting } from '@/hooks/useSubmitting';

import { validateCategoryForm } from './categoryFormValidation';
import EmojiQuickPicks from './EmojiQuickPicks';

interface Props {
  /** Accessible name of the form. */
  label: string;
  submitLabel: string;
  /** Values the form starts with; empty when adding a category. */
  initial?: { name: string; emoji: string };
  /** Names of the other categories. */
  otherNames: readonly string[];
  /** Resolves to whether the category was saved. */
  onSubmit: (name: string, emoji: string) => Promise<boolean>;
  /** When provided, a cancel button is shown. */
  onCancel?: () => void;
}

const EMPTY = { name: '', emoji: '' };

/**
 * Inline form for a category's emoji and name, used both to add and to edit
 * one. A successful submit returns the fields to their initial values.
 */
export default function CategoryForm({
  label,
  submitLabel,
  initial = EMPTY,
  otherNames,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState(initial.name);
  const [emoji, setEmoji] = useState(initial.emoji);
  const [error, setError] = useState<string | null>(null);
  const { submitting, run } = useSubmitting();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateCategoryForm(name, emoji, otherNames);
    setError(problem);
    if (problem) {
      return;
    }
    void run(async () => {
      if (await onSubmit(name.trim(), emoji.trim())) {
        setName(initial.name);
        setEmoji(initial.emoji);
      }
    });
  };

  return (
    <form aria-label={label} onSubmit={handleSubmit} className='space-y-2'>
      <div className='flex flex-wrap gap-2'>
        <input
          type='text'
          aria-label='分類圖示'
          placeholder='圖示'
          value={emoji}
          onChange={e => setEmoji(e.target.value)}
          className={`${INPUT_CLS} w-16! shrink-0 text-center`}
        />
        <input
          type='text'
          aria-label='分類名稱'
          placeholder='分類名稱，例如：咖啡廳'
          maxLength={FIELD_LIMITS.categoryName}
          value={name}
          onChange={e => setName(e.target.value)}
          className={`${INPUT_CLS} w-40! min-w-0 flex-1`}
        />
        <Button type='submit' disabled={submitting} className='shrink-0'>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant='ghost' onClick={onCancel} className='shrink-0'>
            取消
          </Button>
        )}
      </div>
      <EmojiQuickPicks value={emoji} onPick={setEmoji} />
      {error && <p className='text-sm text-destructive'>{error}</p>}
    </form>
  );
}
