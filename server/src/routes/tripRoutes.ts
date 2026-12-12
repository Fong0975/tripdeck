import { Router } from 'express';

// Import each controller directly from its source file rather than the
// `controllers/trip` barrel: swagger-autogen cannot trace a handler through
// an `export * from` re-export, so it would silently drop that endpoint's
// #swagger.* documentation.
import * as backupTransferController from '../controllers/backup/backupTransferController';
import * as imageController from '../controllers/imageController';
import * as attractionController from '../controllers/trip/attractionController';
import * as connectionController from '../controllers/trip/connectionController';
import * as dayLocationController from '../controllers/trip/dayLocationController';
import * as dayNoteController from '../controllers/trip/dayNoteController';
import * as tripCrudController from '../controllers/trip/tripCrudController';
import { backupUpload, upload } from '../middleware/upload';
import { validateIdParams } from '../middleware/validateIdParam';

import checklistTripRoutes from './checklistTripRoutes';

const router = Router();

// Rejects non-positive-integer ids with 400 before any handler runs; this also
// covers the checklist routes mounted under `/:tripId/checklist`.
validateIdParams(router, [
  'tripId',
  'dayId',
  'attractionId',
  'connectionId',
  'locationId',
  'imageId',
]);

// Trip CRUD
router.get('/', tripCrudController.getTrips);
router.post('/', tripCrudController.createTrip);
router.get('/:tripId', tripCrudController.getTrip);
router.put('/:tripId', tripCrudController.updateTrip);
router.delete('/:tripId', tripCrudController.deleteTrip);

// Full trip content (days + attractions + connections)
router.get('/:tripId/content', tripCrudController.getTripContent);

// Backup export/import
router.post('/export', backupTransferController.exportTrips);
router.post(
  '/import',
  backupUpload.single('file'),
  backupTransferController.importTrips,
);

// Attractions
router.post(
  '/:tripId/days/:dayId/attractions',
  attractionController.addAttraction,
);
router.post(
  '/:tripId/attractions',
  attractionController.addUnscheduledAttraction,
);
router.patch(
  '/:tripId/attractions/unscheduled/order',
  attractionController.reorderUnscheduledAttractions,
);
router.put(
  '/:tripId/attractions/:attractionId',
  attractionController.updateAttraction,
);
router.delete(
  '/:tripId/attractions/:attractionId',
  attractionController.deleteAttraction,
);
router.post(
  '/:tripId/attractions/:attractionId/duplicate',
  attractionController.duplicateAttraction,
);
router.patch(
  '/:tripId/days/:dayId/attractions/order',
  attractionController.reorderAttractions,
);
router.patch(
  '/:tripId/attractions/:attractionId/move',
  attractionController.moveAttraction,
);

// Day locations
router.post(
  '/:tripId/days/:dayId/locations',
  dayLocationController.addDayLocation,
);
router.put(
  '/:tripId/locations/:locationId',
  dayLocationController.updateDayLocation,
);
router.delete(
  '/:tripId/locations/:locationId',
  dayLocationController.deleteDayLocation,
);

// Day notes
router.put('/:tripId/days/:dayId/notes', dayNoteController.updateDayNotes);

// Connections
router.post(
  '/:tripId/days/:dayId/connections',
  connectionController.addConnection,
);
router.put(
  '/:tripId/connections/:connectionId',
  connectionController.updateConnection,
);
router.delete(
  '/:tripId/connections/:connectionId',
  connectionController.deleteConnection,
);

// Attraction images
router.post(
  '/:tripId/attractions/:attractionId/images',
  upload.single('image'),
  imageController.uploadAttractionImage,
);
router.delete(
  '/:tripId/attractions/:attractionId/images/:imageId',
  imageController.deleteAttractionImage,
);

// Connection images
router.post(
  '/:tripId/connections/:connectionId/images',
  upload.single('image'),
  imageController.uploadConnectionImage,
);
router.delete(
  '/:tripId/connections/:connectionId/images/:imageId',
  imageController.deleteConnectionImage,
);

// Trip images
router.post(
  '/:tripId/images',
  upload.single('image'),
  imageController.uploadTripImage,
);
router.delete('/:tripId/images/:imageId', imageController.deleteTripImage);

// Day images
router.post(
  '/:tripId/days/:dayId/images',
  upload.single('image'),
  imageController.uploadDayImage,
);
router.delete(
  '/:tripId/days/:dayId/images/:imageId',
  imageController.deleteDayImage,
);

// Checklist
router.use('/:tripId/checklist', checklistTripRoutes);

export default router;
