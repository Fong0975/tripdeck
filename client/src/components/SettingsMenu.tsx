import { Briefcase, FolderInput, Settings, Tags } from 'lucide-react';

import HoverMenu from '@/components/ui/HoverMenu';

export interface SettingsMenuProps {
  onManageCategories: () => void;
  onOpenTemplate: () => void;
  onImportExport: () => void;
}

/** Navbar settings button whose dropdown lists app-level actions. */
export default function SettingsMenu({
  onManageCategories,
  onOpenTemplate,
  onImportExport,
}: SettingsMenuProps) {
  return (
    <HoverMenu
      ariaLabel='設定'
      trigger={
        <Settings
          size={20}
          className='transition-transform duration-300 ease-out group-focus-within:rotate-45 group-hover:rotate-45'
        />
      }
      sections={[
        {
          title: '清單管理',
          items: [
            {
              label: '景點分類',
              icon: <Tags size={16} />,
              onSelect: onManageCategories,
            },
            {
              label: '行李清單模板',
              icon: <Briefcase size={16} />,
              onSelect: onOpenTemplate,
            },
          ],
        },
        {
          title: '資料備份',
          items: [
            {
              label: '匯入 / 匯出',
              icon: <FolderInput size={16} />,
              onSelect: onImportExport,
            },
          ],
        },
      ]}
    />
  );
}
