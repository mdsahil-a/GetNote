import multer from 'multer';
import ApiError from '../utils/ApiError.js';

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Endpoint not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Number(process.env.MAX_PDF_SIZE_MB) || 15;
      message = `PDF file exceeds the maximum allowed size of ${maxMb} MB.`;
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field. Upload the PDF using the "file" field.';
    } else {
      message = `File upload error: ${err.message}`;
    }
  } else if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with these unique details already exists.';
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced record does not exist.';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid identifier or input format.';
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Input violates database validation rules.';
  } else if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    message = 'An unexpected server error occurred. Please try again later.';
    details = null;
  }

  if (statusCode >= 500) {
    console.error('[GetNote Error]', {
      path: req.originalUrl,
      method: req.method,
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
}

