import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import * as authController from '../controllers/authController.js';
import authenticate from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
  },
});

router.post(
  '/register',
  authRateLimiter,
  [
    body('fullName')
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage('Full name must be between 2 and 150 characters.'),
    body('registerNumber')
      .trim()
      .isLength({ min: 5, max: 50 })
      .withMessage('Registration number is required (5-50 characters).'),
    body('dateOfBirth')
      .trim()
      .isISO8601()
      .withMessage('Date of birth must be a valid date (YYYY-MM-DD).'),
    body('branch').trim().notEmpty().withMessage('Branch is required.'),
    body('email')
      .optional({ values: 'falsy' })
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address.')
      .isLength({ max: 150 }),
    handleValidationErrors,
  ],
  authController.register,
);

router.post(
  '/login',
  authRateLimiter,
  [
    body('registerNumber').trim().notEmpty().withMessage('Registration number is required.'),
    body('dateOfBirth')
      .trim()
      .isISO8601()
      .withMessage('Date of birth must be a valid date (YYYY-MM-DD).'),
    body('branch').trim().notEmpty().withMessage('Branch is required.'),
    handleValidationErrors,
  ],
  authController.login,
);

router.get('/me', authenticate, authController.getMe);
router.post('/logout', authenticate, authController.logout);

export default router;

