import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@/components/ui/toast';
import { moveAttraction, reorderAttractions } from '@/utils/storage';

import { executeMovePlan } from './executeMovePlan';
import type { MovePlan } from './planMove';

vi.mock('@/utils/storage');

vi.mock('@/components/ui/toast');

const reorder: MovePlan = {
  type: 'reorder',
  dayId: 10,
  orderedIds: [2, 1],
  brokenConnections: 0,
};
const move: MovePlan = {
  type: 'move',
  attractionId: 1,
  targetDayId: 20,
  targetIndex: 0,
  brokenConnections: 0,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(moveAttraction).mockResolvedValue(undefined);
  vi.mocked(reorderAttractions).mockResolvedValue(undefined);
});

describe('executeMovePlan', () => {
  it.each([
    { name: 'a reorder', plan: reorder, fails: false, reloads: 1 },
    { name: 'a move', plan: move, fails: false, reloads: 1 },
    { name: 'a failed reorder', plan: reorder, fails: true, reloads: 0 },
    { name: 'a failed move', plan: move, fails: true, reloads: 1 },
  ])(
    'reloads $reloads time(s) after $name',
    async ({ plan, fails, reloads }) => {
      if (fails) {
        vi.mocked(moveAttraction).mockRejectedValue(new Error('network'));
        vi.mocked(reorderAttractions).mockRejectedValue(new Error('network'));
      }
      const onReload = vi.fn().mockResolvedValue(undefined);

      await executeMovePlan(1, plan, onReload);

      expect(onReload).toHaveBeenCalledTimes(reloads);
      expect(showToast).toHaveBeenCalledTimes(fails ? 1 : 0);
    },
  );
});
