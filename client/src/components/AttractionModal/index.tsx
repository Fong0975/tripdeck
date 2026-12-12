import { FIELD_LIMITS } from '@tripdeck/shared';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';

import CategorySelect from '@/components/AttractionCategories/CategorySelect';
import { INPUT_CLS } from '@/components/ui/formStyles';
import { useEntityImages } from '@/hooks/useEntityImages';
import { useSubmitting } from '@/hooks/useSubmitting';
import type { Attraction, AttractionDraft } from '@/types';
import type { StagedImage } from '@/utils/stagedImages';
import { deleteAttractionImage, uploadAttractionImage } from '@/utils/storage';

import ImageUploadSection from '../ImageUploadSection';
import MarkdownField from '../MarkdownField';
import StagedImageUploader from '../StagedImageUploader';
import ConfirmDialog from '../ui/ConfirmDialog';
import FieldGroup from '../ui/FieldGroup';
import FormField from '../ui/FormField';
import Modal from '../ui/Modal';
import ModalFooterActions from '../ui/ModalFooterActions';

import ReferenceWebsitesEditor from './ReferenceWebsitesEditor';

interface Props {
  tripId?: number;
  attraction?: Attraction;
  onClose: () => void;
  /** Return the save promise so the modal can block repeat submits until it settles. */
  onSave: (
    attraction: AttractionDraft,
    stagedImages?: StagedImage[],
  ) => Promise<void> | void;
  /** Called after each image upload/delete, which persists immediately even if the modal is later cancelled. */
  onImagesChanged?: () => void;
}

const empty: AttractionDraft = {
  id: 0,
  name: '',
  categoryId: null,
  googleMapUrl: '',
  notes: '',
  nearbyAttractions: '',
  startTime: '',
  endTime: '',
  referenceWebsites: [],
  images: [],
};

export default function AttractionModal({
  tripId,
  attraction,
  onClose,
  onSave,
  onImagesChanged,
}: Props) {
  const [form, setForm] = useState<AttractionDraft>(
    attraction ? { ...attraction } : { ...empty },
  );
  const attractionId = attraction?.id;
  const isEditing = Boolean(attractionId);
  const {
    images,
    handleUpload: handleUploadImage,
    handleDelete: handleDeleteImage,
  } = useEntityImages({
    initialImages: attraction?.images ?? [],
    upload:
      tripId && attractionId
        ? (file, title) =>
            uploadAttractionImage(tripId, attractionId, file, title)
        : undefined,
    remove:
      tripId && attractionId
        ? imageId => deleteAttractionImage(tripId, attractionId, imageId)
        : undefined,
    onImagesChanged,
  });
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [error, setError] = useState('');
  const [hasWebsiteDraft, setHasWebsiteDraft] = useState(false);
  const [pendingAction, setPendingAction] = useState<'close' | 'save' | null>(
    null,
  );
  const { submitting, run } = useSubmitting();

  const set = (key: keyof AttractionDraft, value: unknown) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const doSave = () =>
    run(() =>
      onSave(
        { ...form, name: form.name.trim(), images },
        isEditing ? undefined : stagedImages,
      ),
    );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      return setError('請輸入景點名稱');
    }
    if (hasWebsiteDraft) {
      return setPendingAction('save');
    }
    void doSave();
  };

  const handleClose = () => {
    if (hasWebsiteDraft) {
      return setPendingAction('close');
    }
    onClose();
  };

  return (
    <>
      <Modal
        title={attraction ? '編輯景點' : '新增景點'}
        onClose={handleClose}
        maxWidth='max-w-lg'
      >
        <form onSubmit={handleSubmit} className='space-y-4'>
          <FormField label='景點名稱 *'>
            {id => (
              <input
                id={id}
                value={form.name}
                onChange={e => {
                  set('name', e.target.value);
                  setError('');
                }}
                placeholder='例：淺草寺'
                maxLength={FIELD_LIMITS.name}
                className={INPUT_CLS}
              />
            )}
          </FormField>

          <CategorySelect
            value={form.categoryId ?? null}
            onChange={categoryId => set('categoryId', categoryId)}
          />

          <div className='flex gap-3'>
            <FormField label='開始時間' className='flex-1'>
              {id => (
                <input
                  id={id}
                  type='time'
                  value={form.startTime ?? ''}
                  onChange={e => set('startTime', e.target.value || null)}
                  className={INPUT_CLS}
                />
              )}
            </FormField>
            <FormField label='結束時間' className='flex-1'>
              {id => (
                <input
                  id={id}
                  type='time'
                  value={form.endTime ?? ''}
                  onChange={e => set('endTime', e.target.value || null)}
                  className={INPUT_CLS}
                />
              )}
            </FormField>
          </div>

          <FormField label='Google Maps 連結'>
            {id => (
              <>
                <div className='flex gap-2'>
                  <input
                    id={id}
                    value={form.googleMapUrl ?? ''}
                    onChange={e => set('googleMapUrl', e.target.value)}
                    placeholder='https://maps.google.com/...'
                    className={`${INPUT_CLS} flex-1`}
                  />
                  {form.googleMapUrl && (
                    <a
                      href={form.googleMapUrl}
                      target='_blank'
                      rel='noopener noreferrer'
                      aria-label='開啟 Google Maps 連結'
                      className='rounded-lg p-2 text-primary transition-colors hover:bg-primary/10 pointer-coarse:flex pointer-coarse:min-w-10 pointer-coarse:items-center pointer-coarse:justify-center'
                    >
                      <ExternalLink size={18} />
                    </a>
                  )}
                </div>
                <p className='mt-1 text-xs text-muted-foreground'>
                  地圖會優先從連結取得座標，支援含座標的完整連結與
                  maps.app.goo.gl
                  短網址；留空或無法解析時，會改用景點名稱查詢位置。
                </p>
              </>
            )}
          </FormField>

          <MarkdownField
            label='補充資訊'
            value={form.notes ?? ''}
            onChange={v => set('notes', v)}
            placeholder='票價、開放時間、注意事項... (支援 Markdown 語法)'
            rows={4}
            previewMinHeight='min-h-24'
          />

          <MarkdownField
            label='附近景點'
            value={form.nearbyAttractions ?? ''}
            onChange={v => set('nearbyAttractions', v)}
            placeholder='附近可順遊的景點... (支援 Markdown 語法)'
            rows={6}
            previewMinHeight='min-h-48'
          />

          <ReferenceWebsitesEditor
            websites={form.referenceWebsites ?? []}
            onChange={websites => set('referenceWebsites', websites)}
            onDraftChange={setHasWebsiteDraft}
          />

          <FieldGroup label='圖片'>
            {isEditing ? (
              <ImageUploadSection
                images={images}
                onUpload={handleUploadImage}
                onDelete={handleDeleteImage}
              />
            ) : (
              <StagedImageUploader onImagesChange={setStagedImages} />
            )}
          </FieldGroup>

          {error && <p className='text-sm text-destructive'>{error}</p>}

          <ModalFooterActions onCancel={handleClose} submitting={submitting} />
        </form>
      </Modal>

      {pendingAction && (
        <ConfirmDialog
          title='尚有未加入的參考網站'
          message={
            pendingAction === 'save'
              ? '您輸入的參考網站尚未點選「+」加入，儲存後將不會包含此網站。是否要捨棄並繼續儲存？'
              : '您輸入的參考網站尚未點選「+」加入，離開後將不會保留。是否要捨棄並離開？'
          }
          confirmLabel={pendingAction === 'save' ? '捨棄並儲存' : '捨棄並離開'}
          cancelLabel='返回修改'
          onCancel={() => setPendingAction(null)}
          onConfirm={() => {
            setPendingAction(null);
            if (pendingAction === 'save') {
              void doSave();
            } else {
              onClose();
            }
          }}
        />
      )}
    </>
  );
}
