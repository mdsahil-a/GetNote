import path from 'node:path';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const maxMb = Number(process.env.MAX_PDF_SIZE_MB) || 15;
export const MAX_PDF_BYTES = maxMb * 1024 * 1024;

const storage = multer.memoryStorage();

function pdfFileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfExt = ext === '.pdf';
  const isPdfMime = file.mimetype === 'application/pdf';

  if (!isPdfExt || !isPdfMime) {
    return cb(new ApiError(400, 'Only valid PDF files (.pdf, application/pdf) are allowed.'));
  }

  cb(null, true);
}

export const uploadPdfMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
  },
  fileFilter: pdfFileFilter,
});

/**
 * Inspect actual uploaded buffer bytes rather than trusting only MIME headers.
 * Valid PDF files begin with the "%PDF-" signature (ISO 32000 allows it within the first 1024 bytes).
 */
export function validatePdfBinaryContent(req, res, next) {
  if (!req.file) {
    return next(new ApiError(400, 'A PDF file is required.'));
  }

  const buffer = req.file.buffer;
  if (!buffer || buffer.length < 8) {
    return next(new ApiError(400, 'Uploaded PDF file is empty or corrupted.'));
  }

  const headSlice = buffer.subarray(0, Math.min(buffer.length, 1024)).toString('latin1');
  if (!headSlice.includes('%PDF-')) {
    return next(
      new ApiError(400, 'Invalid PDF file content. File signature does not match a real PDF.'),
    );
  }

  next();
}

