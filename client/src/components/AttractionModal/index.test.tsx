import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AttractionCategoriesContext } from '@/components/AttractionCategories/AttractionCategoriesContext';
import { useEntityImages } from '@/hooks/useEntityImages';
import { makeAttraction } from '@/test-utils/fixtures';
import { submitForm } from '@/test-utils/queries';
import { makeMounter, setupUser } from '@/test-utils/render';

import AttractionModal from './index';

vi.mock('@/hooks/useEntityImages', () => ({
  useEntityImages: vi.fn(),
}));

vi.mock('@/components/MarkdownField', async () => ({
  default: (await import('@/test-utils/stubs')).MarkdownFieldStub,
}));

vi.mock('../ImageUploadSection', () => ({
  default: ({
    onUpload,
    onDelete,
  }: {
    onUpload: (file: File, title: string) => void;
    onDelete: (imageId: number) => void;
  }) => (
    <div data-testid='image-upload-section'>
      <button
        type='button'
        onClick={() => onUpload(new File(['a'], 'a.jpg'), 'Uploaded title')}
      >
        upload image
      </button>
      <button type='button' onClick={() => onDelete(42)}>
        delete image
      </button>
    </div>
  ),
}));

vi.mock('./ReferenceWebsitesEditor', () => ({
  default: ({
    onChange,
    onDraftChange,
  }: {
    onChange: (websites: { url: string; title: string }[]) => void;
    onDraftChange?: (hasDraft: boolean) => void;
  }) => (
    <div data-testid='reference-websites-editor'>
      <button
        type='button'
        onClick={() => onChange([{ url: 'https://x.example.com', title: 'X' }])}
      >
        change websites
      </button>
      <button type='button' onClick={() => onDraftChange?.(true)}>
        set website draft
      </button>
      <button type='button' onClick={() => onDraftChange?.(false)}>
        clear website draft
      </button>
    </div>
  ),
}));

vi.mock('../StagedImageUploader', () => ({
  default: ({
    onImagesChange,
  }: {
    onImagesChange: (images: { file: File; title: string }[]) => void;
  }) => (
    <div data-testid='staged-image-uploader'>
      <button
        type='button'
        onClick={() =>
          onImagesChange([{ file: new File(['a'], 'a.jpg'), title: 'Staged' }])
        }
      >
        stage image
      </button>
    </div>
  ),
}));

const editingAttraction = makeAttraction({ id: 5, name: 'Existing' });

const renderModal = makeMounter<ComponentProps<typeof AttractionModal>>(
  AttractionModal,
  () => ({ onClose: vi.fn(), onSave: vi.fn() }),
);

describe('AttractionModal', () => {
  beforeEach(() => {
    vi.mocked(useEntityImages).mockReturnValue({
      images: [],
      handleUpload: vi.fn(),
      handleDelete: vi.fn(),
    });
  });

  it.each([
    {
      description: 'no attraction is provided (create mode)',
      attraction: undefined,
      expectedTitle: '新增景點',
      expectedImageTestId: 'staged-image-uploader',
      otherImageTestId: 'image-upload-section',
    },
    {
      description: 'an attraction with a non-zero id is provided (edit mode)',
      attraction: editingAttraction,
      expectedTitle: '編輯景點',
      expectedImageTestId: 'image-upload-section',
      otherImageTestId: 'staged-image-uploader',
    },
  ])(
    'renders the matching title and image uploader when $description',
    ({ attraction, expectedTitle, expectedImageTestId, otherImageTestId }) => {
      renderModal({ attraction });

      expect(
        screen.getByRole('heading', { name: expectedTitle }),
      ).toBeInTheDocument();
      expect(screen.getByTestId(expectedImageTestId)).toBeInTheDocument();
      expect(screen.queryByTestId(otherImageTestId)).not.toBeInTheDocument();
    },
  );

  it.each([
    { description: 'the name is empty', name: '' },
    { description: 'the name is whitespace-only', name: '   ' },
  ])(
    'shows a required-field error and does not save when $description',
    async ({ name }) => {
      const user = setupUser();
      const onSave = vi.fn();
      renderModal({ onSave });

      if (name) {
        await user.type(screen.getByPlaceholderText('例：淺草寺'), name);
      }
      await user.click(screen.getByRole('button', { name: '儲存' }));

      expect(screen.getByText('請輸入景點名稱')).toBeInTheDocument();
      expect(onSave).not.toHaveBeenCalled();
    },
  );

  it.each([
    {
      description: 'creating a new attraction',
      attraction: undefined,
      typedName: '  淺草寺  ',
      expectedName: '淺草寺',
      stageImage: true,
      expectedSecondArg: [{ file: expect.any(File), title: 'Staged' }],
    },
    {
      description: 'editing an existing attraction',
      attraction: makeAttraction({ id: 5, name: '  Existing  ' }),
      typedName: null,
      expectedName: 'Existing',
      stageImage: false,
      expectedSecondArg: undefined,
    },
  ])(
    'calls onSave with the trimmed name when $description',
    async ({
      attraction,
      typedName,
      expectedName,
      stageImage,
      expectedSecondArg,
    }) => {
      const user = setupUser();
      const onSave = vi.fn();
      renderModal({ attraction, onSave });

      if (typedName !== null) {
        const nameInput = screen.getByPlaceholderText('例：淺草寺');
        await user.clear(nameInput);
        await user.type(nameInput, typedName);
      }
      if (stageImage) {
        await user.click(screen.getByRole('button', { name: 'stage image' }));
      }
      await user.click(screen.getByRole('button', { name: '儲存' }));

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ name: expectedName }),
        expectedSecondArg,
      );
    },
  );

  it.each([
    { label: '景點名稱 *', placeholder: '例：淺草寺' },
    { label: 'Google Maps 連結', placeholder: 'https://maps.google.com/...' },
  ])('names the input "$label"', ({ label, placeholder }) => {
    renderModal();

    expect(screen.getByLabelText(label)).toHaveAttribute(
      'placeholder',
      placeholder,
    );
  });

  it('shows the Google Maps external link when a URL is set', () => {
    renderModal({
      attraction: makeAttraction({
        id: 5,
        name: 'A',
        googleMapUrl: 'https://maps.google.com/x',
      }),
    });

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      'https://maps.google.com/x',
    );
  });

  it('hides the Google Maps external link when no URL is set', () => {
    renderModal({
      attraction: makeAttraction({ id: 5, name: 'A', googleMapUrl: '' }),
    });

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('explains how the link is used to place the attraction on the map', () => {
    renderModal();

    expect(
      screen.getByText(/maps\.app\.goo\.gl 短網址.*改用景點名稱查詢位置/),
    ).toBeInTheDocument();
  });

  it('calls onClose when the cancel button is clicked', async () => {
    const user = setupUser();
    const onClose = vi.fn();
    renderModal({ onClose });

    await user.click(screen.getByRole('button', { name: '取消' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      field: 'googleMapUrl',
      placeholder: 'https://maps.google.com/...',
      typed: 'https://maps.google.com/x',
    },
    {
      field: 'notes',
      placeholder: '票價、開放時間、注意事項... (支援 Markdown 語法)',
      typed: 'Ticket info',
    },
    {
      field: 'nearbyAttractions',
      placeholder: '附近可順遊的景點... (支援 Markdown 語法)',
      typed: 'Nearby spot',
    },
  ])(
    'updates $field via its onChange and includes it in the saved attraction',
    async ({ field, placeholder, typed }) => {
      const user = setupUser();
      const onSave = vi.fn();
      renderModal({ attraction: editingAttraction, onSave });

      await user.type(screen.getByPlaceholderText(placeholder), typed);
      await user.click(screen.getByRole('button', { name: '儲存' }));

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ [field]: typed }),
        undefined,
      );
    },
  );

  it.each([
    { field: 'startTime', label: '開始時間' },
    { field: 'endTime', label: '結束時間' },
  ])(
    'sets $field to the typed time, and to null when cleared',
    async ({ field, label }) => {
      const onSave = vi.fn();
      renderModal({ attraction: editingAttraction, onSave });
      const timeInput = screen.getByLabelText(label);

      fireEvent.change(timeInput, { target: { value: '10:30' } });
      fireEvent.click(screen.getByRole('button', { name: '儲存' }));

      expect(onSave).toHaveBeenLastCalledWith(
        expect.objectContaining({ [field]: '10:30' }),
        undefined,
      );

      fireEvent.change(timeInput, { target: { value: '' } });
      // The first save puts the footer into its "儲存中…" state until the
      // submit settles, so wait for the save button to come back.
      fireEvent.click(await screen.findByRole('button', { name: '儲存' }));

      expect(onSave).toHaveBeenLastCalledWith(
        expect.objectContaining({ [field]: null }),
        undefined,
      );
    },
  );

  it.each([
    { from: null, choose: '🍜 餐廳', expected: 1 },
    { from: 1, choose: '未分類', expected: null },
  ])(
    'saves categoryId $expected after choosing $choose',
    async ({ from, choose, expected }) => {
      const user = setupUser();
      const onSave = vi.fn();
      const category = { id: 1, name: '餐廳', emoji: '🍜', sortOrder: 0 };
      render(
        <AttractionCategoriesContext.Provider
          value={{ categories: [category], reload: vi.fn() }}
        >
          <AttractionModal
            attraction={makeAttraction({ id: 5, categoryId: from })}
            onClose={vi.fn()}
            onSave={onSave}
          />
        </AttractionCategoriesContext.Provider>,
      );

      await user.selectOptions(screen.getByLabelText('分類'), choose);
      await user.click(screen.getByRole('button', { name: '儲存' }));

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: expected }),
        undefined,
      );
    },
  );

  it('includes the updated reference websites list in the saved attraction', async () => {
    const user = setupUser();
    const onSave = vi.fn();
    renderModal({ attraction: editingAttraction, onSave });

    await user.click(screen.getByRole('button', { name: 'change websites' }));
    await user.click(screen.getByRole('button', { name: '儲存' }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceWebsites: [{ url: 'https://x.example.com', title: 'X' }],
      }),
      undefined,
    );
  });

  describe('unsaved reference website draft guard', () => {
    it('asks for confirmation instead of saving when a website draft is pending', async () => {
      const user = setupUser();
      const onSave = vi.fn();
      renderModal({ attraction: editingAttraction, onSave });

      await user.click(
        screen.getByRole('button', { name: 'set website draft' }),
      );
      await user.click(screen.getByRole('button', { name: '儲存' }));

      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('尚有未加入的參考網站')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '捨棄並儲存' }));

      expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('returns to the form without saving when the save confirmation is cancelled', async () => {
      const user = setupUser();
      const onSave = vi.fn();
      renderModal({ attraction: editingAttraction, onSave });

      await user.click(
        screen.getByRole('button', { name: 'set website draft' }),
      );
      await user.click(screen.getByRole('button', { name: '儲存' }));
      await user.click(screen.getByRole('button', { name: '返回修改' }));

      expect(onSave).not.toHaveBeenCalled();
      expect(
        screen.queryByText('尚有未加入的參考網站'),
      ).not.toBeInTheDocument();
    });

    it('asks for confirmation instead of closing when cancel is clicked with a pending website draft', async () => {
      const user = setupUser();
      const onClose = vi.fn();
      renderModal({ attraction: editingAttraction, onClose });

      await user.click(
        screen.getByRole('button', { name: 'set website draft' }),
      );
      await user.click(screen.getByRole('button', { name: '取消' }));

      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByText('尚有未加入的參考網站')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '捨棄並離開' }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('saves directly without a confirmation once the website draft is cleared', async () => {
      const user = setupUser();
      const onSave = vi.fn();
      renderModal({ attraction: editingAttraction, onSave });

      await user.click(
        screen.getByRole('button', { name: 'set website draft' }),
      );
      await user.click(
        screen.getByRole('button', { name: 'clear website draft' }),
      );
      await user.click(screen.getByRole('button', { name: '儲存' }));

      expect(onSave).toHaveBeenCalledTimes(1);
      expect(
        screen.queryByText('尚有未加入的參考網站'),
      ).not.toBeInTheDocument();
    });
  });

  it('wires the useEntityImages upload and delete handlers to ImageUploadSection when editing', async () => {
    const handleUpload = vi.fn();
    const handleDelete = vi.fn();
    vi.mocked(useEntityImages).mockReturnValue({
      images: [],
      handleUpload,
      handleDelete,
    });
    const user = setupUser();
    renderModal({ attraction: editingAttraction });

    await user.click(screen.getByRole('button', { name: 'upload image' }));
    expect(handleUpload).toHaveBeenCalledWith(
      expect.any(File),
      'Uploaded title',
    );

    await user.click(screen.getByRole('button', { name: 'delete image' }));
    expect(handleDelete).toHaveBeenCalledWith(42);
  });

  it('passes onImagesChanged through to useEntityImages', () => {
    const onImagesChanged = vi.fn();
    renderModal({ attraction: editingAttraction, onImagesChanged });

    expect(useEntityImages).toHaveBeenCalledWith(
      expect.objectContaining({ onImagesChanged }),
    );
  });

  it('ignores repeated submits until the pending save settles', async () => {
    let resolveSave!: () => void;
    const onSave = vi.fn(
      () =>
        new Promise<void>(resolve => {
          resolveSave = resolve;
        }),
    );
    const { container } = renderModal({
      attraction: editingAttraction,
      onSave,
    });

    submitForm(container);
    submitForm(container);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole('button', { name: '儲存中…' }),
    ).toBeDisabled();

    await act(async () => resolveSave());
    submitForm(container);

    expect(onSave).toHaveBeenCalledTimes(2);
  });
});
