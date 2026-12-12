import { Router } from 'express';
import { param } from 'express-validator';
import * as documentController from '../controllers/documentController.js';
import authenticate from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(authenticate);

// Specific collection & search routes must precede /:id
router.get('/search', documentController.searchDocuments);
router.get('/papers', documentController.getPapers);
router.get('/notes', documentController.getNotes);
router.get('/', documentController.getAllDocuments);

const validateDocumentId = [
  param('id').isUUID().withMessage('Invalid document ID format.'),
  handleValidationErrors,
];

router.get('/:id', validateDocumentId, documentController.getDocumentById);
router.get('/:id/preview', validateDocumentId, documentController.previewDocument);
router.get('/:id/download', validateDocumentId, documentController.downloadDocument);

export default router;

