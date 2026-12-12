import { useState } from 'react';

import MarkdownContent from './MarkdownContent';
import { INPUT_CLS } from './ui/formStyles';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  /** Tailwind min-height class applied to the preview panel. */
  previewMinHeight?: string;
}

/**
 * Labeled textarea with an edit/preview toggle for Markdown content, sharing
 * the tab UI and rendering used across the attraction and travel-connection
 * forms.
 */
export default function MarkdownField({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  previewMinHeight = 'min-h-24',
}: Props) {
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');

  return (
    <div>
      <div className='mb-1.5 flex items-center justify-between'>
        <label className='text-sm font-medium text-foreground'>{label}</label>
        <div className='flex overflow-hidden rounded-md border border-border text-xs'>
          <button
            type='button'
            aria-pressed={tab === 'edit'}
            onClick={() => setTab('edit')}
            className={`px-2.5 py-0.5 transition-colors ${
              tab === 'edit'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            編輯
          </button>
          <button
            type='button'
            aria-pressed={tab === 'preview'}
            onClick={() => setTab('preview')}
            className={`px-2.5 py-0.5 transition-colors ${
              tab === 'preview'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            預覽
          </button>
        </div>
      </div>
      {tab === 'edit' ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows}
          className={`${INPUT_CLS} resize-none font-mono text-sm`}
        />
      ) : (
        <div
          className={`border-border bg-background text-foreground ${previewMinHeight} rounded-lg border px-3 py-2 text-sm`}
        >
          {value.trim() ? (
            <MarkdownContent>{value}</MarkdownContent>
          ) : (
            <span className='text-xs text-muted-foreground'>尚無內容</span>
          )}
        </div>
      )}
    </div>
  );
}
