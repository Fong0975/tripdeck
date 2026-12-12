import type { CoverControl } from '@/utils/tripCover';

import Checkbox from './ui/Checkbox';

interface Props<K> {
  cover: CoverControl<K>;
}

/**
 * Keeps the uploaded images off the home page, showing a random photo instead.
 * Unticking it goes back to the automatic cover.
 */
export default function RandomCoverCheckbox<K>({ cover }: Props<K>) {
  return (
    <label className='flex min-h-9 cursor-pointer items-center gap-2 text-sm text-foreground'>
      <Checkbox
        checked={cover.choice === 'random'}
        onChange={e => cover.onChange(e.target.checked ? 'random' : 'auto')}
      />
      首頁使用隨機圖片
    </label>
  );
}
