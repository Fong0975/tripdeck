import { Info } from 'lucide-react';
import { useEffect, useState } from 'react';

import useHoverTapDisclosure from '@/hooks/useHoverTapDisclosure';

import GithubIcon from './ui/GithubIcon';

const GITHUB_URL = 'https://github.com/Fong0975/tripdeck';

/**
 * Info button whose panel shows the app and API versions, the copyright line
 * and the repository link. It opens on hover, keyboard focus or tap.
 */
export default function AboutMenu() {
  const [apiVersion, setApiVersion] = useState<string | null>(null);
  const { expanded, triggerProps, boundaryProps } = useHoverTapDisclosure();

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
    <div className='group relative' {...boundaryProps}>
      <button
        {...triggerProps}
        type='button'
        aria-label='關於'
        aria-haspopup='true'
        className='rounded-lg p-2 text-muted-foreground transition-colors group-focus-within:bg-accent group-focus-within:text-foreground hover:bg-accent hover:text-foreground focus:outline-hidden pointer-coarse:flex pointer-coarse:size-10 pointer-coarse:items-center pointer-coarse:justify-center'
      >
        <Info
          size={20}
          className='transition-transform duration-300 ease-out group-focus-within:-translate-y-0.5 group-focus-within:scale-110 group-hover:-translate-y-0.5 group-hover:scale-110'
        />
      </button>
      <div
        data-testid='about-menu-panel'
        className={`absolute top-full right-0 z-10 w-max pt-1.5 group-focus-within:block group-hover:block ${
          expanded ? 'block' : 'hidden'
        }`}
      >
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
            Copyright © {new Date().getFullYear()} SWind All rights reserved.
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
  );
}
