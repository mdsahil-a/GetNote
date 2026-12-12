import { Router } from 'express';
import { param } from 'express-validator';
import * as adminController from '../controllers/adminController.js';
import authenticate from '../middleware/authMiddleware.js';
import authorizeRoles from '../middleware/roleMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

const validateId = [
  param('id').isUUID().withMessage('Invalid document ID format.'),
  handleValidationErrors,
];

router.get('/documents', adminController.getAllAdminDocuments);
router.delete('/documents/:id', validateId, adminController.deleteDocument);

export default router;
