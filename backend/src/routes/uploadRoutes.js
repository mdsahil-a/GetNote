import { Router } from 'express';
import { body } from 'express-validator';
import * as uploadController from '../controllers/uploadController.js';
import authenticate from '../middleware/authMiddleware.js';
import {
  uploadPdfMiddleware,
  validatePdfBinaryContent,
} from '../middleware/uploadMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/my-uploads', uploadController.getMyUploads);

router.post(
  '/',
  uploadPdfMiddleware.single('file'),
  validatePdfBinaryContent,
  [
    body('subject').trim().notEmpty().withMessage('Subject name is required.').isLength({ max: 150 }),
    body('branch').trim().notEmpty().withMessage('Branch is required.').isLength({ max: 100 }),
    body('resourceType')
      .optional()
      .isIn(['paper', 'notes', 'question_paper', 'subject_notes'])
      .withMessage('Resource type must be "paper" or "notes".'),
    body('title').optional().trim().isLength({ max: 255 }),
    body('subjectCode').optional().trim().isLength({ max: 50 }),
    body('academicYear').optional().trim().isLength({ max: 50 }),
    body('documentType').optional().trim().isLength({ max: 100 }),
    body('regulation').optional().trim().isLength({ max: 20 }),
    handleValidationErrors,
  ],
  uploadController.uploadDocument,
);

export default router;
