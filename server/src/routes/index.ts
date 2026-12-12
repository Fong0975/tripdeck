import { Router } from 'express';

import appRoutes from './appRoutes';
import attractionCategoryRoutes from './attractionCategoryRoutes';
import backupRoutes from './backupRoutes';
import checklistLocationRoutes from './checklistLocationRoutes';
import checklistTemplateRoutes from './checklistTemplateRoutes';
import mapsRoutes from './mapsRoutes';
import tripRoutes from './tripRoutes';
import weatherRoutes from './weatherRoutes';

const router = Router();

router.use('/', appRoutes);
router.use('/backups', backupRoutes);
router.use('/trips', tripRoutes);
router.use('/attraction-categories', attractionCategoryRoutes);
router.use('/checklist-template', checklistTemplateRoutes);
router.use('/checklist-locations', checklistLocationRoutes);
router.use('/weather', weatherRoutes);
router.use('/maps', mapsRoutes);

export default router;
