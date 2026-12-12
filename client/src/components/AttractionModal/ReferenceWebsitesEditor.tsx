import { FIELD_LIMITS } from '@tripdeck/shared';
import { Plus, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { fetchPageTitle } from '@/api/pageTitle';
import { INPUT_CLS, LABEL_CLS } from '@/components/ui/formStyles';
import type { ReferenceWebsite } from '@/types';

interface Props {
  websites: ReferenceWebsite[];
  onChange: (websites: ReferenceWebsite[]) => void;
  /** Called whenever the URL/title draft fields have unsaved content that hasn't been added via the "+" button. */
  onDraftChange?: (hasDraft: boolean) => void;
}

const decodeHtmlEntities = (str: string): string => {
  const el = document.createElement('textarea');
  el.innerHTML = str;
  return el.value.replace(/\s+/g, ' ').trim();
};

/** Cuts `str` to at most `max` code points, the unit the server limits by. */
const truncateCodePoints = (str: string, max: number): string =>
  Array.from(str).slice(0, max).join('');

/**
 * List editor for an attraction's reference websites, including a debounced
 * fetch of the page title to suggest as the link's display name.
 */
export default function ReferenceWebsitesEditor({
  websites,
  onChange,
  onDraftChange,
}: Props) {
  const [newWebsite, setNewWebsite] = useState<ReferenceWebsite>({
    url: '',
    title: '',
  });
  const [suggestedTitle, setSuggestedTitle] = useState('');
  const [titleFetchStatus, setTitleFetchStatus] = useState<
    'idle' | 'loading' | 'found' | 'not-found'
  >('idle');

  useEffect(() => {
    onDraftChange?.(Boolean(newWebsite.url.trim() || newWebsite.title.trim()));
  }, [newWebsite, onDraftChange]);

  useEffect(() => {
    const url = newWebsite.url.trim();
    /* eslint-disable react-hooks/set-state-in-effect -- reset the lookup state synchronously when the URL changes, before the debounced fetch */
    if (!url) {
      setSuggestedTitle('');
      setTitleFetchStatus('idle');
      return;
    }
    setSuggestedTitle('');
    setTitleFetchStatus('loading');
    /* eslint-enable react-hooks/set-state-in-effect */
    const timer = setTimeout(async () => {
      try {
        const title = await fetchPageTitle(url, AbortSignal.timeout(10000));
        if (title) {
          setSuggestedTitle(
            truncateCodePoints(decodeHtmlEntities(title), FIELD_LIMITS.name),
          );
          setTitleFetchStatus('found');
        } else {
          setTitleFetchStatus('not-found');
        }
      } catch {
        setTitleFetchStatus('not-found');
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [newWebsite.url]);

  const addWebsite = () => {
    const url = newWebsite.url.trim();
    const title = newWebsite.title.trim();
    if (!url || !title) {
      return;
    }
    onChange([...websites, { url, title }]);
    setNewWebsite({ url: '', title: '' });
    setSuggestedTitle('');
    setTitleFetchStatus('idle');
  };

  const removeWebsite = (idx: number) =>
    onChange(websites.filter((_, i) => i !== idx));

  return (
    <div>
      <label className={LABEL_CLS}>參考網站</label>
      <div className='space-y-2'>
        {websites.map((site, idx) => (
          <div key={idx} className='flex items-center gap-2'>
            <a
              href={site.url}
              target='_blank'
              rel='noopener noreferrer'
              className='flex-1 truncate text-sm text-primary hover:underline'
            >
              {site.title || site.url}
            </a>
            <button
              type='button'
              onClick={() => removeWebsite(idx)}
              aria-label={`刪除參考網站「${site.title || site.url}」`}
              className='p-1 text-muted-foreground transition-colors hover:text-destructive'
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <div className='space-y-1.5'>
          <input
            value={newWebsite.url}
            onChange={e =>
              setNewWebsite(prev => ({ ...prev, url: e.target.value }))
            }
            placeholder='https://...'
            className={`${INPUT_CLS} text-sm`}
          />
          <div className='flex gap-2'>
            <input
              value={newWebsite.title}
              onChange={e =>
                setNewWebsite(prev => ({
                  ...prev,
                  title: e.target.value,
                }))
              }
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addWebsite();
                }
              }}
              placeholder='標題 *'
              maxLength={FIELD_LIMITS.name}
              className={`${INPUT_CLS} flex-1 text-sm`}
            />
            {titleFetchStatus !== 'idle' && (
              <button
                type='button'
                aria-label='帶入網頁標題'
                disabled={titleFetchStatus !== 'found'}
                title={
                  titleFetchStatus === 'found'
                    ? `帶入：${suggestedTitle}`
                    : titleFetchStatus === 'loading'
                      ? '正在取得網頁標題...'
                      : '無法取得網頁標題'
                }
                onClick={() =>
                  setNewWebsite(prev => ({
                    ...prev,
                    title: suggestedTitle,
                  }))
                }
                className={`shrink-0 rounded-lg p-2 transition-colors ${
                  titleFetchStatus === 'found'
                    ? 'text-primary hover:bg-primary/10'
                    : 'cursor-not-allowed text-muted-foreground'
                }`}
              >
                <Wand2 size={16} />
              </button>
            )}
            <button
              type='button'
              onClick={addWebsite}
              aria-label='新增參考網站'
              className='shrink-0 rounded-lg p-2 text-primary transition-colors hover:bg-primary/10'
            >
              <Plus size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
