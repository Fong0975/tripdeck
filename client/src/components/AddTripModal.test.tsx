import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { showToast } from '@/components/ui/toast';
import { makeImage, makeTrip } from '@/test-utils/fixtures';
import { fillDateField, selectFile, submitForm } from '@/test-utils/queries';
import { createTrip, updateTrip, uploadTripImage } from '@/utils/storage';

import AddTripModal from './AddTripModal';

vi.mock('@/utils/storage');

vi.mock('@/components/ui/toast');

// Pin the timezone so the startDate -> endDate auto-calculation (which round
// trips through Date/toISOString) produces a deterministic result.
process.env.TZ = 'UTC';

describe('AddTripModal', () => {
  it.each([
    {
      description: 'the title is blank',
      setup: (container: HTMLElement) => {
        fillDateField(container, 'startDate', '2026-01-01');
      },
      expectedError: '請輸入旅程名稱',
    },
    {
      description: 'the travel period is not selected',
      setup: () => {
        fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
          target: { value: 'My Trip' },
        });
      },
      expectedError: '請選擇旅遊期間',
    },
    {
      description: 'the end date is before the start date',
      setup: (container: HTMLElement) => {
        fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
          target: { value: 'My Trip' },
        });
        fillDateField(container, 'startDate', '2026-01-10');
        fillDateField(container, 'endDate', '2026-01-05');
      },
      expectedError: '結束日期不能早於開始日期',
    },
  ])(
    'shows an error and does not create a trip when $description',
    ({ setup, expectedError }) => {
      const { container } = render(
        <AddTripModal onClose={vi.fn()} onAdded={vi.fn()} />,
      );
      setup(container);

      submitForm(container);

      expect(screen.getByText(expectedError)).toBeInTheDocument();
      expect(createTrip).not.toHaveBeenCalled();
    },
  );

  it('auto-fills the end date to 3 days after the start date', () => {
    const { container } = render(
      <AddTripModal onClose={vi.fn()} onAdded={vi.fn()} />,
    );

    fillDateField(container, 'startDate', '2026-01-01');

    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    const endInput = container.querySelector(
      'input[name="endDate"]',
    ) as HTMLInputElement;
    expect(endInput.value).toBe('2026-01-04');
  });

  it('creates the trip and reports it to the parent on success', async () => {
    const trip = makeTrip({
      title: 'My Trip',
      destination: 'Japan',
      endDate: '2026-01-04',
    });
    vi.mocked(createTrip).mockResolvedValue(trip);
    const onAdded = vi.fn();
    const { container } = render(
      <AddTripModal onClose={vi.fn()} onAdded={onAdded} />,
    );

    fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
      target: { value: '  My Trip  ' },
    });
    fillDateField(container, 'startDate', '2026-01-01');
    submitForm(container);

    expect(createTrip).toHaveBeenCalledWith({
      title: 'My Trip',
      destination: undefined,
      startDate: '2026-01-01',
      endDate: '2026-01-04',
      description: undefined,
    });
    await waitFor(() => {
      expect(onAdded).toHaveBeenCalledWith({ ...trip, images: [] });
    });
    expect(uploadTripImage).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('success', '已建立旅程。');
  });

  it('uploads staged images after creating the trip and reports them to the parent', async () => {
    const trip = makeTrip({ title: 'My Trip', endDate: '2026-01-04' });
    vi.mocked(createTrip).mockResolvedValue(trip);
    const newImage = makeImage({ id: 5, filename: 'a.jpg', title: 'Cover' });
    vi.mocked(uploadTripImage).mockResolvedValue(newImage);
    const onAdded = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <AddTripModal onClose={vi.fn()} onAdded={onAdded} />,
    );

    fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
      target: { value: 'My Trip' },
    });
    fillDateField(container, 'startDate', '2026-01-01');

    const file = new File(['a'], 'a.jpg', { type: 'image/jpeg' });
    selectFile(container, file);
    await user.type(screen.getByPlaceholderText('圖片標題（必填）'), 'Cover');
    await user.click(screen.getByText('加入圖片'));

    submitForm(container);

    await waitFor(() =>
      expect(uploadTripImage).toHaveBeenCalledWith(1, file, 'Cover'),
    );
    expect(onAdded).toHaveBeenCalledWith({ ...trip, images: [newImage] });
    expect(showToast).toHaveBeenCalledWith('success', '已建立旅程。');
  });

  it('still reports the created trip with a warning when an image upload fails', async () => {
    const trip = makeTrip({ title: 'My Trip', endDate: '2026-01-04' });
    vi.mocked(createTrip).mockResolvedValue(trip);
    vi.mocked(uploadTripImage).mockRejectedValueOnce(new Error('too big'));
    const onAdded = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <AddTripModal onClose={vi.fn()} onAdded={onAdded} />,
    );

    fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
      target: { value: 'My Trip' },
    });
    fillDateField(container, 'startDate', '2026-01-01');
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));
    await user.type(screen.getByPlaceholderText('圖片標題（必填）'), 'Cover');
    await user.click(screen.getByText('加入圖片'));
    submitForm(container);

    await waitFor(() =>
      expect(onAdded).toHaveBeenCalledWith({ ...trip, images: [] }),
    );
    expect(createTrip).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledWith(
      'warning',
      '已儲存，但部分圖片上傳失敗',
    );
  });

  const chooseSecondImage = (user: UserEvent) =>
    user.click(screen.getAllByRole('button', { name: '設為首頁圖片' })[1]);
  const chooseRandom = (user: UserEvent) =>
    user.click(screen.getByRole('checkbox', { name: '首頁使用隨機圖片' }));

  it.each([
    {
      name: 'the chosen image by its new id',
      choose: chooseSecondImage,
      failedUpload: null,
      updateFails: false,
      saved: 12,
      toasts: [['success', '已建立旅程。']],
    },
    {
      name: 'a random cover',
      choose: chooseRandom,
      failedUpload: null,
      updateFails: false,
      saved: 'random',
      toasts: [['success', '已建立旅程。']],
    },
    {
      name: 'nothing when the chosen image fails to upload',
      choose: chooseSecondImage,
      failedUpload: 'b.jpg',
      updateFails: false,
      saved: null,
      toasts: [['warning', '已儲存，但部分圖片上傳失敗']],
    },
    {
      name: 'the cover, warning when that fails',
      choose: chooseRandom,
      failedUpload: null,
      updateFails: true,
      saved: 'random',
      toasts: [['warning', '已建立旅程，但首頁圖片設定失敗']],
    },
  ])(
    'saves $name',
    async ({ choose, failedUpload, updateFails, saved, toasts }) => {
      const trip = makeTrip({ title: 'My Trip', endDate: '2026-01-04' });
      vi.mocked(createTrip).mockResolvedValue(trip);
      vi.mocked(uploadTripImage).mockImplementation(async (_id, file) => {
        if (file.name === failedUpload) {
          throw new Error('too big');
        }
        return makeImage({ id: file.name === 'a.jpg' ? 11 : 12 });
      });
      if (updateFails) {
        vi.mocked(updateTrip).mockRejectedValue(new Error('network error'));
      } else {
        vi.mocked(updateTrip).mockResolvedValue(trip);
      }
      const onAdded = vi.fn();
      const user = userEvent.setup();
      const { container } = render(
        <AddTripModal onClose={vi.fn()} onAdded={onAdded} />,
      );
      fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
        target: { value: 'My Trip' },
      });
      fillDateField(container, 'startDate', '2026-01-01');
      for (const name of ['a.jpg', 'b.jpg']) {
        selectFile(container, new File([name], name, { type: 'image/jpeg' }));
        await user.type(screen.getByPlaceholderText('圖片標題（必填）'), name);
        await user.click(screen.getByText('加入圖片'));
      }
      await choose(user);

      submitForm(container);

      await waitFor(() => expect(onAdded).toHaveBeenCalledTimes(1));
      expect(vi.mocked(updateTrip).mock.calls).toEqual(
        saved === null ? [] : [[trip.id, { cover: saved }]],
      );
      expect(vi.mocked(showToast).mock.calls).toEqual(toasts);
    },
  );

  it('ignores repeated submits while the trip is being created', async () => {
    let resolveCreate!: (trip: ReturnType<typeof makeTrip>) => void;
    vi.mocked(createTrip).mockReturnValue(
      new Promise(resolve => {
        resolveCreate = resolve;
      }),
    );
    const onAdded = vi.fn();
    const { container } = render(
      <AddTripModal onClose={vi.fn()} onAdded={onAdded} />,
    );

    fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
      target: { value: 'My Trip' },
    });
    fillDateField(container, 'startDate', '2026-01-01');
    submitForm(container);
    submitForm(container);

    expect(createTrip).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('建立中…')).toBeDisabled();

    resolveCreate(makeTrip());
    await waitFor(() => expect(onAdded).toHaveBeenCalledTimes(1));
  });

  it('shows a progress dialog when creating takes a while and hides it afterwards', async () => {
    let resolveCreate!: (trip: ReturnType<typeof makeTrip>) => void;
    vi.mocked(createTrip).mockReturnValue(
      new Promise(resolve => {
        resolveCreate = resolve;
      }),
    );
    const onAdded = vi.fn();
    const { container } = render(
      <AddTripModal onClose={vi.fn()} onAdded={onAdded} />,
    );
    fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
      target: { value: 'My Trip' },
    });
    fillDateField(container, 'startDate', '2026-01-01');

    submitForm(container);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    expect(await screen.findByRole('status')).toHaveTextContent(
      '建立旅程中，請稍候…',
    );

    resolveCreate(makeTrip());
    await waitFor(() => expect(onAdded).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    );
  });

  it('shows an error and does not report to the parent on failure', async () => {
    vi.mocked(createTrip).mockRejectedValue(new Error('network error'));
    const onAdded = vi.fn();
    const { container } = render(
      <AddTripModal onClose={vi.fn()} onAdded={onAdded} />,
    );

    fireEvent.change(screen.getByPlaceholderText('例：東京五日遊'), {
      target: { value: 'My Trip' },
    });
    fillDateField(container, 'startDate', '2026-01-01');
    submitForm(container);

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        'error',
        '建立旅程失敗，請稍後再試',
      ),
    );
    expect(onAdded).not.toHaveBeenCalled();
  });

  it('calls onClose when cancel is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<AddTripModal onClose={onClose} onAdded={vi.fn()} />);

    await user.click(screen.getByText('取消'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
