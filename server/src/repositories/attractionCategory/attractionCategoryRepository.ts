import type { AttractionCategory } from '@tripdeck/shared';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';

import pool from '../../config/database';
import { isDuplicateEntryError } from '../../utils/sql';
import { withTransaction } from '../../utils/withTransaction';
import {
  nextSiblingOrder,
  reorderSiblings,
  type ReorderResult,
} from '../checklist/shared/siblingOrder';

const CATEGORY_TABLE = 'attraction_categories';

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
  emoji: string;
  sort_order: number;
}

function toCategory(row: CategoryRow): AttractionCategory {
  return {
    id: row.id,
    name: row.name,
    emoji: row.emoji,
    sortOrder: row.sort_order,
  };
}

/** Outcome of {@link createCategory}. */
export type CreateCategoryResult =
  { status: 'created'; category: AttractionCategory } | { status: 'duplicate' };

/** Outcome of {@link updateCategory}. */
export type UpdateCategoryResult =
  | { status: 'updated'; category: AttractionCategory }
  | { status: 'duplicate' }
  | { status: 'not_found' };

/**
 * Lists the attraction categories in display order.
 *
 * @returns Every category, ordered by `sort_order`.
 */
export async function listCategories(): Promise<AttractionCategory[]> {
  const [rows] = await pool.execute<CategoryRow[]>(
    `SELECT id, name, emoji, sort_order FROM ${CATEGORY_TABLE} ORDER BY sort_order, id`,
  );
  return rows.map(toCategory);
}

/**
 * Looks up one category.
 *
 * @param id - Category id.
 * @returns The category, or null when it does not exist.
 */
export async function getCategory(
  id: number,
): Promise<AttractionCategory | null> {
  const [rows] = await pool.execute<CategoryRow[]>(
    `SELECT id, name, emoji, sort_order FROM ${CATEGORY_TABLE} WHERE id = ?`,
    [id],
  );
  return rows[0] ? toCategory(rows[0]) : null;
}

/**
 * Inserts a category after the existing ones.
 *
 * @param conn - Connection with an open transaction.
 * @param name - Category name.
 * @param emoji - Category emoji.
 * @returns The inserted category.
 */
export async function insertCategory(
  conn: PoolConnection,
  name: string,
  emoji: string,
): Promise<AttractionCategory> {
  const sortOrder = await nextSiblingOrder(conn, CATEGORY_TABLE, null);
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO ${CATEGORY_TABLE} (name, emoji, sort_order) VALUES (?, ?, ?)`,
    [name, emoji, sortOrder],
  );
  return { id: result.insertId, name, emoji, sortOrder };
}

/**
 * Appends a category.
 *
 * @param name - Validated category name.
 * @param emoji - Validated single emoji.
 * @returns The created category, or `duplicate` when the name is taken.
 */
export async function createCategory(
  name: string,
  emoji: string,
): Promise<CreateCategoryResult> {
  try {
    return await withTransaction<CreateCategoryResult>(async conn => ({
      status: 'created',
      category: await insertCategory(conn, name, emoji),
    }));
  } catch (err) {
    if (isDuplicateEntryError(err)) {
      return { status: 'duplicate' };
    }
    throw err;
  }
}

/**
 * Replaces a category's name and emoji.
 *
 * @param id - Category id.
 * @param name - Validated category name.
 * @param emoji - Validated single emoji.
 * @returns The updated category, `not_found`, or `duplicate` when another
 *   category has the name.
 */
export async function updateCategory(
  id: number,
  name: string,
  emoji: string,
): Promise<UpdateCategoryResult> {
  try {
    await pool.execute(
      `UPDATE ${CATEGORY_TABLE} SET name = ?, emoji = ? WHERE id = ?`,
      [name, emoji, id],
    );
  } catch (err) {
    if (isDuplicateEntryError(err)) {
      return { status: 'duplicate' };
    }
    throw err;
  }
  const category = await getCategory(id);
  return category ? { status: 'updated', category } : { status: 'not_found' };
}

/**
 * Deletes a category. Its attractions become uncategorized through the
 * foreign key's `ON DELETE SET NULL`.
 *
 * @param id - Category id.
 * @returns True when the category existed and was deleted.
 */
export async function deleteCategory(id: number): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM ${CATEGORY_TABLE} WHERE id = ?`,
    [id],
  );
  return result.affectedRows > 0;
}

/**
 * Renumbers the categories.
 *
 * @param orderedIds - Every category id, in the desired order.
 * @returns `reordered`, or `invalid_order` when the list is not exactly the
 *   existing categories.
 */
export function reorderCategories(
  orderedIds: readonly unknown[],
): Promise<ReorderResult> {
  return reorderSiblings(CATEGORY_TABLE, null, orderedIds);
}
