import { Router } from 'express';
import { body } from 'express-validator';
import * as userController from '../controllers/userController.js';
import authenticate from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);

router.put(
  '/profile',
  [
    body('fullName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage('Full name must be between 2 and 150 characters.'),
    body('email')
      .optional({ values: 'null' })
      .custom((value) => value === '' || value === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      .withMessage('Please provide a valid email address.'),
    handleValidationErrors,
  ],
  userController.updateProfile,
);

export default router;

