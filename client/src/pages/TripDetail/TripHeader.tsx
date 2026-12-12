import {
  ArrowLeft,
  ChevronDown,
  Download,
  Ellipsis,
  Loader2,
  Moon,
  Pencil,
  Sun,
} from 'lucide-react';

import HoverMenu from '@/components/ui/HoverMenu';
import IconButton from '@/components/ui/IconButton';
import useHoverTapDisclosure from '@/hooks/useHoverTapDisclosure';
import { useTheme } from '@/hooks/useTheme';
import type { Trip } from '@/types';

import TripHeaderSummary from './TripHeaderSummary';

interface Props {
  trip: Trip;
  onBack: () => void;
  onExport: () => void;
  onEdit: () => void;
  exporting?: boolean;
}

/**
 * Top bar of the trip page: back button, title/summary and the trip actions.
 * Wide screens show the actions as buttons. Compact screens collect them in the
 * trip menu, which there also holds the theme toggle because the page hides the
 * navbar; system settings are listed before the trip's own.
 */
export default function TripHeader({
  trip,
  onBack,
  onExport,
  onEdit,
  exporting = false,
}: Props) {
  const { expanded, toggle, triggerProps, boundaryProps } =
    useHoverTapDisclosure();
  const { theme, toggle: toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const exportLabel = exporting ? '匯出中…' : '匯出';
  const exportTitle = '匯出行程';
  const ExportIcon = exporting ? Loader2 : Download;
  const exportIconClassName = exporting ? 'animate-spin' : undefined;

  return (
    <div
      className='relative border-b border-border bg-card/50 one-row:min-w-0 one-row:flex-1 one-row:border-b-0'
      {...boundaryProps}
    >
      <div className='mx-auto flex max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:p-4 compact:pt-[calc(0.5rem+env(safe-area-inset-top,0px))] compact:pb-2'>
        <IconButton
          label='返回首頁'
          onClick={onBack}
          className='pointer-coarse:-my-0.5'
        >
          <ArrowLeft size={20} />
        </IconButton>

        <TripHeaderSummary
          trip={trip}
          expanded={expanded}
          triggerProps={triggerProps}
          onEdit={onEdit}
        />

        <IconButton
          label={exportLabel}
          title={exportTitle}
          onClick={onExport}
          disabled={exporting}
          className='-ml-2 self-start pointer-coarse:-my-0.5 compact:hidden'
        >
          <ExportIcon size={18} className={exportIconClassName} />
        </IconButton>

        <div className='hidden compact:block' data-testid='trip-menu'>
          <HoverMenu
            ariaLabel='行程選單'
            trigger={<Ellipsis size={20} />}
            triggerClassName='flex size-9 shrink-0 items-center justify-center rounded-lg pointer-coarse:-my-0.5'
            sections={[
              {
                title: '系統設定',
                items: [
                  {
                    label: isDark ? '切換淺色模式' : '切換深色模式',
                    icon: isDark ? <Sun size={16} /> : <Moon size={16} />,
                    onSelect: toggleTheme,
                  },
                ],
              },
              {
                title: '旅程設定',
                items: [
                  {
                    label: '編輯',
                    icon: <Pencil size={16} />,
                    onSelect: onEdit,
                    title: '編輯旅程資訊',
                  },
                  {
                    label: exportLabel,
                    icon: (
                      <ExportIcon size={16} className={exportIconClassName} />
                    ),
                    onSelect: onExport,
                    disabled: exporting,
                    title: exportTitle,
                  },
                ],
              },
            ]}
          />
        </div>
      </div>

      <button
        type='button'
        onClick={toggle}
        aria-label={expanded ? '收合旅程詳細資訊' : '展開旅程詳細資訊'}
        title={expanded ? '收合旅程詳細資訊' : '展開旅程詳細資訊'}
        className='absolute bottom-0 left-1/2 z-10 flex size-7 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 compact:right-16 compact:left-auto compact:translate-x-0'
      >
        <ChevronDown
          size={14}
          className={`transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>
    </div>
  );
}
