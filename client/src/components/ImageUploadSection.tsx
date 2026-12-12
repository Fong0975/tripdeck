import { useState } from 'react';

import { imageUrl } from '@/api/images';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { showToast } from '@/components/ui/toast';
import type { UploadedImage } from '@/types';
import { type CoverControl, coverTileState, imageId } from '@/utils/tripCover';

import ImageLightbox from './ImageLightbox';
import ImageTile from './ImageTile';
import PendingImageForm from './PendingImageForm';
import RandomCoverCheckbox from './RandomCoverCheckbox';

interface Props {
  images: UploadedImage[];
  onUpload: (file: File, title: string) => Promise<void>;
  onDelete: (imageId: number) => Promise<void>;
  /** Only for trip images, one of which can be the home page cover. */
  cover?: CoverControl<number>;
}

/**
 * Image editor for an entity that already exists on the server: shows its
 * uploaded images (with a lightbox and a confirmed per-image delete) and
 * uploads new ones immediately through `onUpload`.
 */
export default function ImageUploadSection({
  images,
  onUpload,
  onDelete,
  cover,
}: Props) {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<UploadedImage | null>(
    null,
  );

  const handleUpload = async (file: File, title: string) => {
    try {
      await onUpload(file, title);
    } catch (err) {
      showToast(
        'error',
        '上傳失敗，請確認檔案格式（支援 JPG、PNG、GIF、WebP）',
      );
      throw err;
    }
    showToast('success', '已上傳圖片。');
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className='space-y-3'>
      {cover && images.length > 0 && <RandomCoverCheckbox cover={cover} />}

      {/* Existing images */}
      {images.length > 0 && (
        <div className='grid grid-cols-2 gap-2'>
          {images.map((img, idx) => (
            <ImageTile
              key={img.id}
              src={imageUrl(img.filename)}
              title={img.title}
              removeLabel='刪除圖片'
              removeDisabled={deletingId === img.id}
              onRemove={() => setPendingDelete(img)}
              onOpen={() => setLightboxIndex(idx)}
              cover={cover && coverTileState(images, img, cover, imageId)}
            />
          ))}
        </div>
      )}

      <PendingImageForm
        confirmLabel='確認上傳'
        busyLabel='上傳中...'
        onConfirm={handleUpload}
      />

      {pendingDelete && (
        <ConfirmDialog
          title={`確定要刪除「${pendingDelete.title}」嗎？`}
          message='刪除後將無法復原。'
          confirmLabel='刪除'
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setPendingDelete(null);
            void handleDelete(pendingDelete.id);
          }}
        />
      )}

      {lightboxIndex !== null && (
        <ImageLightbox
          images={images}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}
