import { useEffect, useState } from 'react';

import { useObjectUrls } from '@/hooks/useObjectUrls';

import ImageTile from './ImageTile';
import PendingImageForm from './PendingImageForm';

interface StagedImage {
  localId: string;
  file: File;
  title: string;
  previewUrl: string;
}

interface Props {
  onImagesChange: (images: { file: File; title: string }[]) => void;
}

const generateId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/**
 * Local (not-yet-uploaded) image staging UI for a brand-new attraction that
 * doesn't have a server-side id yet. Reports the confirmed staged image list
 * to the parent via onImagesChange so it can be submitted alongside the form.
 */
export default function StagedImageUploader({ onImagesChange }: Props) {
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const objectUrls = useObjectUrls();

  useEffect(() => {
    onImagesChange(stagedImages.map(({ file, title }) => ({ file, title })));
    // Only notify the parent when the confirmed list itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stagedImages]);

  const stageImage = (file: File, title: string) => {
    setStagedImages(prev => [
      ...prev,
      {
        localId: generateId(),
        file,
        title,
        previewUrl: objectUrls.create(file),
      },
    ]);
  };

  const removeStagedImage = (target: StagedImage) => {
    objectUrls.revoke(target.previewUrl);
    setStagedImages(prev => prev.filter(i => i.localId !== target.localId));
  };

  return (
    <div className='space-y-3'>
      {stagedImages.length > 0 && (
        <div className='grid grid-cols-2 gap-2'>
          {stagedImages.map(img => (
            <ImageTile
              key={img.localId}
              src={img.previewUrl}
              title={img.title}
              removeLabel='移除圖片'
              onRemove={() => removeStagedImage(img)}
            />
          ))}
        </div>
      )}
      <PendingImageForm confirmLabel='加入圖片' onConfirm={stageImage} />
    </div>
  );
}
