import { Router } from 'express';
import { param } from 'express-validator';
import * as savedController from '../controllers/savedController.js';
import authenticate from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(authenticate);

const validateDocumentId = [
  param('documentId').isUUID().withMessage('Invalid document ID format.'),
  handleValidationErrors,
];

router.get('/', savedController.getSavedDocuments);
router.post('/:documentId', validateDocumentId, savedController.saveDocument);
router.delete('/:documentId', validateDocumentId, savedController.removeSavedDocument);

export default router;

