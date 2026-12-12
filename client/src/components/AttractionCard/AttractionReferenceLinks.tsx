import { ExternalLink } from 'lucide-react';

import type { ReferenceWebsite } from '@/types';

interface AttractionReferenceLinksProps {
  referenceWebsites: ReferenceWebsite[];
  /** Whether to render a leading divider, decided by the caller based on what precedes this section. */
  showTopDivider: boolean;
}

export default function AttractionReferenceLinks({
  referenceWebsites,
  showTopDivider,
}: AttractionReferenceLinksProps) {
  return (
    <>
      {showTopDivider && <hr className='mt-3 border-border' />}
      <div className='mt-2 flex flex-wrap gap-1'>
        {referenceWebsites.map((site, i) => (
          <a
            key={i}
            href={site.url}
            target='_blank'
            rel='noopener noreferrer'
            onClick={e => e.stopPropagation()}
            className='flex items-start gap-2 text-sm text-primary hover:underline pointer-coarse:py-2.5'
          >
            <ExternalLink size={14} className='mt-[3px] shrink-0' />
            <span>{site.title || site.url}</span>
          </a>
        ))}
      </div>
    </>
  );
}
