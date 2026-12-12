import type { Request, Response } from 'express';

import { createLogger } from '../../logger';
import * as categoryRepo from '../../repositories/attractionCategory/attractionCategoryRepository';
import { handleReorder } from '../checklist/shared/orderHandlers';
import {
  rejectInvalidBody,
  rejectNotFound,
} from '../checklist/shared/responses';
import { idParam } from '../params';

import {
  CATEGORY_EXISTS_ERROR,
  parseCategoryBody,
} from './attractionCategoryValidation';

const logger = createLogger('attraction-category');

function rejectDuplicate(res: Response, name: string): void {
  logger.warn('Attraction category rejected: name exists', { name });
  res.status(409).json({ error: CATEGORY_EXISTS_ERROR });
}

export async function getCategories(
  _req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attraction Categories']
     #swagger.summary = 'List the attraction categories in display order'
     #swagger.responses[200] = {
       description: 'Categories',
       content: {
         'application/json': {
           schema: {
             type: 'array',
             items: {
               type: 'object',
               properties: {
                 id: { type: 'integer', example: 1 },
                 name: { type: 'string', example: '餐廳' },
                 emoji: { type: 'string', example: '🍽️' },
                 sortOrder: { type: 'integer', example: 0 }
               }
             }
           }
         }
       }
     } */
  res.json(await categoryRepo.listCategories());
}

export async function addCategory(req: Request, res: Response): Promise<void> {
  /* #swagger.tags = ['Attraction Categories']
     #swagger.summary = 'Add an attraction category'
     #swagger.requestBody = {
       required: true,
       content: {
         'application/json': {
           schema: {
             type: 'object',
             required: ['name', 'emoji'],
             properties: {
               name: { type: 'string', example: '購物' },
               emoji: { type: 'string', example: '🛍️' }
             }
           }
         }
       }
     }
     #swagger.responses[201] = { description: 'Category created' }
     #swagger.responses[400] = { description: 'Missing or too long name, or emoji is not a single emoji' }
     #swagger.responses[409] = { description: 'A category with this name already exists' } */
  const parsed = parseCategoryBody(req.body);
  if (!parsed.ok) {
    rejectInvalidBody(res, logger, 'add-attraction-category', parsed.error);
    return;
  }
  const { name, emoji } = parsed.value;
  const result = await categoryRepo.createCategory(name, emoji);
  if (result.status === 'duplicate') {
    rejectDuplicate(res, name);
    return;
  }
  logger.info('Attraction category created', {
    categoryId: result.category.id,
  });
  res.status(201).json(result.category);
}

export async function updateCategory(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attraction Categories']
     #swagger.summary = 'Change the name and emoji of an attraction category'
     #swagger.requestBody = {
       required: true,
       content: {
         'application/json': {
           schema: {
             type: 'object',
             required: ['name', 'emoji'],
             properties: {
               name: { type: 'string', example: '美食' },
               emoji: { type: 'string', example: '🍜' }
             }
           }
         }
       }
     }
     #swagger.responses[200] = { description: 'Category updated' }
     #swagger.responses[400] = { description: 'Missing or too long name, or emoji is not a single emoji' }
     #swagger.responses[404] = { description: 'Category not found' }
     #swagger.responses[409] = { description: 'A category with this name already exists' } */
  const categoryId = idParam(req, 'categoryId');
  const parsed = parseCategoryBody(req.body);
  if (!parsed.ok) {
    rejectInvalidBody(res, logger, 'update-attraction-category', parsed.error, {
      categoryId,
    });
    return;
  }
  const { name, emoji } = parsed.value;
  const result = await categoryRepo.updateCategory(categoryId, name, emoji);
  if (result.status === 'duplicate') {
    rejectDuplicate(res, name);
    return;
  }
  if (result.status === 'not_found') {
    rejectNotFound(
      res,
      logger,
      'Attraction category',
      'Update-attraction-category rejected: category not found',
      { categoryId },
    );
    return;
  }
  logger.info('Attraction category updated', { categoryId });
  res.json(result.category);
}

export async function reorderCategories(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attraction Categories']
     #swagger.summary = 'Reorder the attraction categories'
     #swagger.description = 'orderedIds must list every category exactly once.'
     #swagger.responses[204] = { description: 'Categories reordered' }
     #swagger.responses[400] = { description: 'orderedIds is not an array of positive integers, or does not list every category exactly once' } */
  await handleReorder(
    {
      logger,
      label: 'Attraction categories',
      body: req.body,
      meta: {},
      reorder: categoryRepo.reorderCategories,
    },
    res,
  );
}

export async function deleteCategory(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attraction Categories']
     #swagger.summary = 'Delete an attraction category'
     #swagger.description = 'Attractions of the category become uncategorized.'
     #swagger.responses[204] = { description: 'Category deleted' }
     #swagger.responses[404] = { description: 'Category not found' } */
  const categoryId = idParam(req, 'categoryId');
  if (!(await categoryRepo.deleteCategory(categoryId))) {
    rejectNotFound(
      res,
      logger,
      'Attraction category',
      'Delete-attraction-category rejected: category not found',
      { categoryId },
    );
    return;
  }
  logger.info('Attraction category deleted', { categoryId });
  res.status(204).send();
}
