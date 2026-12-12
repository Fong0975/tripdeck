import { DEFAULT_ATTRACTION_CATEGORIES } from '@tripdeck/shared';

import pool from '../config/database';
import { createLogger } from '../logger';
import { placeholders } from '../utils/sql';

const logger = createLogger('db');

/**
 * Inserts the default attraction categories. Call it only right after the
 * category table was created: seeding on every start-up would bring back
 * categories the user deleted.
 */
export async function seedAttractionCategories(): Promise<void> {
  const params = DEFAULT_ATTRACTION_CATEGORIES.flatMap(
    ({ name, emoji }, index) => [name, emoji, index],
  );
  await pool.execute(
    `INSERT IGNORE INTO attraction_categories (name, emoji, sort_order)
     VALUES ${DEFAULT_ATTRACTION_CATEGORIES.map(() => `(${placeholders(3)})`).join(', ')}`,
    params,
  );
  logger.info('Seeded default attraction categories', {
    names: DEFAULT_ATTRACTION_CATEGORIES.map(category => category.name),
  });
}
