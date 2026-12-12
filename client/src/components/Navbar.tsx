import { Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useTheme } from '@/hooks/useTheme';

import AboutMenu from './AboutMenu';
import SettingsMenu from './SettingsMenu';
import IconButton from './ui/IconButton';

interface Props {
  /** When provided, a settings menu with an import/export entry is shown. */
  onImportExport?: () => void;
}

export default function Navbar({ onImportExport }: Props) {
  const { theme, toggle } = useTheme();

  return (
    <header
      className='sticky top-0 z-50 border-b border-border glass'
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className='mx-auto flex h-16 max-w-7xl items-center justify-between px-4'>
        <Link
          to='/'
          className='flex items-center gap-1.5 transition-opacity hover:opacity-80 pointer-coarse:min-h-10'
        >
          <img
            src='/icons/logo-192.png'
            alt='Tripdeck Logo'
            className='size-10 object-contain'
          />
          <span className='text-xl font-semibold text-foreground'>
            Tripdeck
          </span>
        </Link>

        <div className='flex items-center gap-1'>
          <IconButton label='切換主題' onClick={toggle} className='group'>
            {theme === 'dark' ? (
              <Sun
                size={20}
                className='transition-transform duration-300 ease-out group-hover:rotate-45'
              />
            ) : (
              <Moon
                size={20}
                className='transition-transform duration-300 ease-out group-hover:-rotate-12'
              />
            )}
          </IconButton>

          {onImportExport && <SettingsMenu onImportExport={onImportExport} />}

          <AboutMenu />
        </div>
      </div>
    </header>
  );
}
