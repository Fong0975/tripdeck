import { Info, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useTheme } from '@/hooks/useTheme';

import SettingsMenu from './SettingsMenu';
import GithubIcon from './ui/GithubIcon';
import IconButton from './ui/IconButton';

const GITHUB_URL = 'https://github.com/Fong0975/tripdeck';

interface Props {
  /** When provided, a settings menu with an import/export entry is shown. */
  onImportExport?: () => void;
}

export default function Navbar({ onImportExport }: Props) {
  const { theme, toggle } = useTheme();
  const [apiVersion, setApiVersion] = useState<string | null>(null);

  useEffect(() => {
    const domain = import.meta.env.VITE_API_DOMAIN;
    const port =
      import.meta.env.VITE_API_PUBLIC_PORT || import.meta.env.VITE_API_PORT;
    /* v8 ignore next -- domain truthy branch depends on VITE_API_DOMAIN env var, not set in test env */
    const apiBase = domain ? `${domain}:${port}` : '';
    fetch(`${apiBase}/api/info`)
      .then(res => res.json())
      .then((data: { version: string }) => setApiVersion(data.version))
      .catch(() => {});
  }, []);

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

          <div className='group relative'>
            <button
              aria-label='關於'
              aria-haspopup='true'
              className='rounded-lg p-2 text-muted-foreground transition-colors group-focus-within:bg-accent group-focus-within:text-foreground hover:bg-accent hover:text-foreground focus:outline-hidden pointer-coarse:flex pointer-coarse:size-10 pointer-coarse:items-center pointer-coarse:justify-center'
            >
              <Info
                size={20}
                className='transition-transform duration-300 ease-out group-focus-within:-translate-y-0.5 group-focus-within:scale-110 group-hover:-translate-y-0.5 group-hover:scale-110'
              />
            </button>
            <div className='absolute top-full right-0 z-10 hidden w-max pt-1.5 group-focus-within:block group-hover:block'>
              <div className='rounded-lg border border-border bg-card px-3 py-2 text-card-foreground shadow-md'>
                <p className='text-xs font-medium'>
                  Tripdeck {__APP_VERSION__}
                  {apiVersion && (
                    <span className='ml-1 font-normal text-muted-foreground'>
                      (API v{apiVersion})
                    </span>
                  )}
                </p>
                <p className='mt-0.5 text-xs whitespace-nowrap text-muted-foreground'>
                  Copyright © {new Date().getFullYear()} SWind All rights
                  reserved.
                </p>
                <a
                  href={GITHUB_URL}
                  target='_blank'
                  rel='noopener noreferrer'
                  role='menuitem'
                  className='mt-2 flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground pointer-coarse:min-h-10'
                >
                  <GithubIcon size={14} />
                  GitHub
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
