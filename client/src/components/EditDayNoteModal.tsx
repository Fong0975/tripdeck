import type { UpdateDayBody } from '@tripdeck/shared';
import { useState } from 'react';

import { LABEL_CLS, TEXTAREA_CLS } from '@/components/ui/formStyles';
import { useEntityImages } from '@/hooks/useEntityImages';
import { useSubmitting } from '@/hooks/useSubmitting';
import type { DayPlan } from '@/types';
import { deleteDayImage, uploadDayImage } from '@/utils/storage';

import ImageUploadSection from './ImageUploadSection';
import LocationEditor from './LocationEditor';
import Modal from './ui/Modal';
import ModalFooterActions from './ui/ModalFooterActions';

interface Props {
  tripId: number;
  day: DayPlan;
  onClose: () => void;
  /** Return the save promise so the modal can block repeat submits until it settles. */
  onSave: (data: UpdateDayBody) => Promise<void> | void;
  /** Called after each image upload/delete, which persists immediately even if the modal is later cancelled. */
  onImagesChanged?: () => void;
}

/** A day's settings dialog: its locations, notes and images. */
export default function EditDayNoteModal({
  tripId,
  day,
  onClose,
  onSave,
  onImagesChanged,
}: Props) {
  const [notes, setNotes] = useState(day.notes ?? '');
  const [locations, setLocations] = useState(() =>
    day.locations.map(location => location.name),
  );
  const {
    images,
    handleUpload: handleUploadImage,
    handleDelete: handleDeleteImage,
  } = useEntityImages({
    initialImages: day.images ?? [],
    upload: (file, title) => uploadDayImage(tripId, day.id, file, title),
    remove: imageId => deleteDayImage(tripId, day.id, imageId),
    onImagesChanged,
  });
  const { submitting, run } = useSubmitting();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() => onSave({ notes: notes.trim() || null, locations }));
  };

  return (
    <Modal title={`第 ${day.day} 天設定`} onClose={onClose} scrollable>
      <form onSubmit={handleSubmit} className='space-y-4'>
        <div>
          <span className={LABEL_CLS}>地區</span>
          <LocationEditor names={locations} onChange={setLocations} />
        </div>

        <div>
          <label className={LABEL_CLS}>備註</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder='這天的備註...'
            rows={4}
            className={TEXTAREA_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>圖片</label>
          <ImageUploadSection
            images={images}
            onUpload={handleUploadImage}
            onDelete={handleDeleteImage}
          />
        </div>

        <ModalFooterActions onCancel={onClose} submitting={submitting} />
      </form>
    </Modal>
  );
}
