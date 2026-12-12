import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import * as categoryRepo from '../../repositories/attractionCategory/attractionCategoryRepository';
import {
  createMockReqRes,
  expectJsonStatus,
  itRejects,
  type RejectCase,
} from '../../test-utils/httpMocks';

import {
  addCategory,
  deleteCategory,
  getCategories,
  reorderCategories,
  updateCategory,
} from './attractionCategoryController';
import {
  CATEGORY_EXISTS_ERROR,
  EMOJI_REQUIRED_ERROR,
} from './attractionCategoryValidation';

vi.mock(
  '../../repositories/attractionCategory/attractionCategoryRepository',
  () => ({
    createCategory: vi.fn(),
    deleteCategory: vi.fn(),
    listCategories: vi.fn(),
    reorderCategories: vi.fn(),
    updateCategory: vi.fn(),
  }),
);

const category = { id: 1, name: '餐廳', emoji: '🍽️', sortOrder: 0 };
const validBody = { name: '餐廳', emoji: '🍽️' };

interface WriteCase {
  name: string;
  handler: (req: Request, res: Response) => Promise<void>;
  body: unknown;
  arrange?: () => void;
  status?: number;
  response: unknown;
}

const writeCases: WriteCase[] = [
  {
    name: 'add rejects an invalid body',
    handler: addCategory,
    body: { name: '餐廳' },
    status: 400,
    response: { error: EMOJI_REQUIRED_ERROR },
  },
  {
    name: 'add rejects a taken name',
    handler: addCategory,
    body: validBody,
    arrange: () =>
      vi
        .mocked(categoryRepo.createCategory)
        .mockResolvedValue({ status: 'duplicate' }),
    status: 409,
    response: { error: CATEGORY_EXISTS_ERROR },
  },
  {
    name: 'add responds with the new category',
    handler: addCategory,
    body: validBody,
    arrange: () =>
      vi
        .mocked(categoryRepo.createCategory)
        .mockResolvedValue({ status: 'created', category }),
    status: 201,
    response: category,
  },
  {
    name: 'update rejects an invalid body',
    handler: updateCategory,
    body: {},
    status: 400,
    response: { error: 'name is required' },
  },
  {
    name: 'update rejects a taken name',
    handler: updateCategory,
    body: validBody,
    arrange: () =>
      vi
        .mocked(categoryRepo.updateCategory)
        .mockResolvedValue({ status: 'duplicate' }),
    status: 409,
    response: { error: CATEGORY_EXISTS_ERROR },
  },
  {
    name: 'update reports a missing category',
    handler: updateCategory,
    body: validBody,
    arrange: () =>
      vi
        .mocked(categoryRepo.updateCategory)
        .mockResolvedValue({ status: 'not_found' }),
    status: 404,
    response: { error: 'Attraction category not found' },
  },
  {
    name: 'update responds with the category',
    handler: updateCategory,
    body: validBody,
    arrange: () =>
      vi
        .mocked(categoryRepo.updateCategory)
        .mockResolvedValue({ status: 'updated', category }),
    response: category,
  },
];

describe('attractionCategoryController', () => {
  it('responds with the categories', async () => {
    vi.mocked(categoryRepo.listCategories).mockResolvedValue([category]);
    const { req, res } = createMockReqRes();

    await getCategories(req, res);

    expect(res.json).toHaveBeenCalledWith([category]);
  });

  it.each(writeCases)(
    '$name',
    async ({ handler, body, arrange, status, response }) => {
      arrange?.();
      const { req, res } = createMockReqRes({
        params: { categoryId: '1' },
        body,
      });

      await handler(req, res);

      if (status) {
        expectJsonStatus(res, status, response);
      } else {
        expect(res.json).toHaveBeenCalledWith(response);
      }
    },
  );

  it.each([
    { deleted: true, status: 204 },
    { deleted: false, status: 404 },
  ])('delete answers $status', async ({ deleted, status }) => {
    vi.mocked(categoryRepo.deleteCategory).mockResolvedValue(deleted);
    const { req, res } = createMockReqRes({ params: { categoryId: '1' } });

    await deleteCategory(req, res);

    expect(res.status).toHaveBeenCalledWith(status);
  });

  it('reorders the categories', async () => {
    vi.mocked(categoryRepo.reorderCategories).mockResolvedValue('reordered');
    const { req, res } = createMockReqRes({ body: { orderedIds: [2, 1] } });

    await reorderCategories(req, res);

    expect(categoryRepo.reorderCategories).toHaveBeenCalledWith([2, 1]);
    expect(res.status).toHaveBeenCalledWith(204);
  });

  const rejectCases: RejectCase[] = [
    {
      name: 'getCategories',
      handler: getCategories,
      arrange: error =>
        vi.mocked(categoryRepo.listCategories).mockRejectedValue(error),
    },
    {
      name: 'deleteCategory',
      handler: deleteCategory,
      req: { params: { categoryId: '1' } },
      arrange: error =>
        vi.mocked(categoryRepo.deleteCategory).mockRejectedValue(error),
    },
  ];
  itRejects(rejectCases);
});
