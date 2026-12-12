import { useState } from 'react';

import { showToast } from '@/components/ui/toast';
import { useSubmitting } from '@/hooks/useSubmitting';
import type { Trip, TripCoverChoice } from '@/types';
import {
  showSavedToast,
  uploadStagedImages,
  type StagedImage,
} from '@/utils/stagedImages';
import { createTrip, updateTrip, uploadTripImage } from '@/utils/storage';
import type { CoverChoice } from '@/utils/tripCover';

import StagedImageUploader from './StagedImageUploader';
import TripFormFields from './TripForm/TripFormFields';
import { useTripForm } from './TripForm/useTripForm';
import type { TripFormValues } from './TripForm/validateTripForm';
import FieldGroup from './ui/FieldGroup';
import Modal from './ui/Modal';
import ModalFooterActions from './ui/ModalFooterActions';
import ProgressDialog from './ui/ProgressDialog';

interface Props {
  onClose: () => void;
  onAdded: (trip: Trip) => void;
}

const EMPTY_TRIP_FORM: TripFormValues = {
  title: '',
  destination: '',
  startDate: '',
  endDate: '',
  description: '',
};

/**
 * Uploads a new trip's staged images, then saves the chosen cover. Failures
 * are reported in the result rather than thrown, as the trip already exists.
 *
 * @param trip - The trip just created.
 * @param stagedImages - Images picked before the trip existed.
 * @param cover - The chosen cover; a file stands for its staged image.
 * @returns The trip as it now is, the number of failed uploads and whether
 *   saving the cover failed. A chosen image that was not uploaded leaves the
 *   cover automatic.
 */
async function saveTripImages(
  trip: Trip,
  stagedImages: StagedImage[],
  cover: CoverChoice<File>,
) {
  let choice: TripCoverChoice = cover === 'random' ? 'random' : 'auto';
  const { uploaded, failedCount } = await uploadStagedImages(
    stagedImages,
    async (file, title) => {
      const image = await uploadTripImage(trip.id, file, title);
      if (file === cover) {
        choice = image.id;
      }
      return image;
    },
  );
  const withImages = { ...trip, images: uploaded };
  if (choice === 'auto') {
    return { trip: withImages, failedCount, coverFailed: false };
  }
  try {
    const updated = await updateTrip(trip.id, { cover: choice });
    return { trip: updated, failedCount, coverFailed: false };
  } catch {
    return { trip: withImages, failedCount, coverFailed: true };
  }
}

/** Modal for creating a new trip, with images staged locally until the trip exists. */
export default function AddTripModal({ onClose, onAdded }: Props) {
  const tripForm = useTripForm(EMPTY_TRIP_FORM, { autoFillEndDate: true });
  const { values: form, error, handleChange, validate } = tripForm;
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [cover, setCover] = useState<CoverChoice<File>>('auto');
  const { submitting, run } = useSubmitting();

  const createWithImages = async () => {
    let trip: Trip;
    try {
      trip = await createTrip({
        title: form.title.trim(),
        destination: form.destination.trim() || undefined,
        startDate: form.startDate,
        endDate: form.endDate,
        description: form.description.trim() || undefined,
      });
    } catch {
      showToast('error', '建立旅程失敗，請稍後再試');
      return;
    }

    const saved = await saveTripImages(trip, stagedImages, cover);
    onAdded(saved.trip);
    // A failed upload is still worth reporting next to a failed cover.
    if (!saved.coverFailed || saved.failedCount > 0) {
      showSavedToast('已建立旅程。', saved.failedCount);
    }
    if (saved.coverFailed) {
      showToast('warning', '已建立旅程，但首頁圖片設定失敗');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      return;
    }
    void run(createWithImages);
  };

  return (
    <>
      <Modal title='新增旅程' onClose={onClose}>
        <form onSubmit={handleSubmit} className='space-y-4'>
          <TripFormFields values={form} onChange={handleChange} />

          <FieldGroup label='圖片'>
            <StagedImageUploader
              onImagesChange={setStagedImages}
              cover={{ choice: cover, onChange: setCover }}
            />
          </FieldGroup>

          {error && <p className='text-sm text-destructive'>{error}</p>}

          <ModalFooterActions
            onCancel={onClose}
            submitLabel='建立旅程'
            submitting={submitting}
            submittingLabel='建立中…'
          />
        </form>
      </Modal>
      <ProgressDialog open={submitting} message='建立旅程中，請稍候…' />
    </>
  );
}
