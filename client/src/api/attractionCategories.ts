import type {
  AttractionCategory,
  CreateAttractionCategoryBody,
  UpdateAttractionCategoryBody,
} from '@tripdeck/shared';

import { api, json } from './client';

export async function getAttractionCategories(): Promise<AttractionCategory[]> {
  return api<AttractionCategory[]>('/api/attraction-categories/');
}

export async function addAttractionCategory(
  data: CreateAttractionCategoryBody,
): Promise<AttractionCategory> {
  return api<AttractionCategory>('/api/attraction-categories/', {
    method: 'POST',
    ...json(data),
  });
}

export async function updateAttractionCategory(
  categoryId: number,
  data: UpdateAttractionCategoryBody,
): Promise<AttractionCategory> {
  return api<AttractionCategory>(`/api/attraction-categories/${categoryId}`, {
    method: 'PUT',
    ...json(data),
  });
}

export async function deleteAttractionCategory(
  categoryId: number,
): Promise<void> {
  await api<void>(`/api/attraction-categories/${categoryId}`, {
    method: 'DELETE',
  });
}

export async function reorderAttractionCategories(
  orderedIds: number[],
): Promise<void> {
  await api<void>('/api/attraction-categories/order', {
    method: 'PATCH',
    ...json({ orderedIds }),
  });
}
