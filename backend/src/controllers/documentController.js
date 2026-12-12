import * as documentService from '../services/documentService.js';

function sanitizeDownloadFilename(name) {
  const safe = String(name || 'document.pdf').replace(/["\r\n\\/]/g, '_');
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}

async function streamPdfResponse(req, res, { disposition }) {
  const isAdmin = req.user?.role === 'admin';
  const { documentId, isPublished, fileName, fileType, pdfBuffer } =
    await documentService.getPdfBinaryByDocumentId(req.params.id, {
      includeUnpublished: isAdmin,
      requesterId: req.user?.id,
    });

  const safeName = sanitizeDownloadFilename(fileName);
  const totalLength = pdfBuffer.length;

  res.setHeader('Content-Type', fileType || 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const rangeHeader = req.headers.range;
  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const [rawStart, rawEnd] = rangeHeader.slice(6).split('-');
    let start = rawStart === '' ? totalLength - Number(rawEnd) : Number.parseInt(rawStart, 10);
    let end = rawEnd === '' ? totalLength - 1 : Number.parseInt(rawEnd, 10);

    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start < 0 ||
      end >= totalLength ||
      start > end
    ) {
      res.setHeader('Content-Range', `bytes */${totalLength}`);
      return res.status(416).end();
    }

    if (disposition === 'attachment' && isPublished && start === 0) {
      await documentService.incrementDownloadCount(documentId);
    } else if (disposition === 'inline' && isPublished && start === 0) {
      await documentService.incrementViewCount(documentId);
    }

    const chunk = pdfBuffer.subarray(start, end + 1);
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${totalLength}`);
    res.setHeader('Content-Length', String(chunk.length));
    return res.send(chunk);
  }

  if (disposition === 'attachment' && isPublished) {
    await documentService.incrementDownloadCount(documentId);
  } else if (disposition === 'inline' && isPublished) {
    await documentService.incrementViewCount(documentId);
  }

  res.setHeader('Content-Length', String(totalLength));
  return res.status(200).send(pdfBuffer);
}

export async function searchDocuments(req, res, next) {
  try {
    const result = await documentService.listPublishedDocuments({
      q: req.query.q || '',
      resourceType: req.query.resourceType || req.query.kind,
      branch: req.query.branch,
      semester: req.query.semester,
      year: req.query.year,
      regulation: req.query.regulation,
      academicYear: req.query.academicYear || req.query.examYear,
      documentType: req.query.documentType || req.query.examType || req.query.noteCategory,
      subject: req.query.subject,
      sortBy: req.query.sortBy,
      page: req.query.page,
      limit: req.query.limit,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllDocuments(req, res, next) {
  try {
    const result = await documentService.listPublishedDocuments({
      q: req.query.q || '',
      resourceType: req.query.resourceType || req.query.kind,
      branch: req.query.branch,
      semester: req.query.semester,
      year: req.query.year,
      regulation: req.query.regulation,
      academicYear: req.query.academicYear || req.query.examYear,
      documentType: req.query.documentType || req.query.examType || req.query.noteCategory,
      subject: req.query.subject,
      sortBy: req.query.sortBy,
      page: req.query.page,
      limit: req.query.limit,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPapers(req, res, next) {
  try {
    const result = await documentService.listPublishedDocuments({
      q: req.query.q || '',
      resourceType: 'paper',
      branch: req.query.branch,
      semester: req.query.semester,
      year: req.query.year,
      regulation: req.query.regulation,
      academicYear: req.query.academicYear || req.query.examYear,
      documentType: req.query.documentType || req.query.examType,
      subject: req.query.subject,
      sortBy: req.query.sortBy,
      page: req.query.page,
      limit: req.query.limit,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getNotes(req, res, next) {
  try {
    const result = await documentService.listPublishedDocuments({
      q: req.query.q || '',
      resourceType: 'notes',
      branch: req.query.branch,
      semester: req.query.semester,
      year: req.query.year,
      regulation: req.query.regulation,
      academicYear: req.query.academicYear || req.query.examYear,
      documentType: req.query.documentType || req.query.noteCategory,
      subject: req.query.subject,
      sortBy: req.query.sortBy,
      page: req.query.page,
      limit: req.query.limit,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDocumentById(req, res, next) {
  try {
    const isAdmin = req.user?.role === 'admin';
    const { document } = await documentService.getDocumentById(req.params.id, {
      includeUnpublished: isAdmin,
      requesterId: req.user?.id,
    });

    if (document.isPublished) {
      await documentService.incrementViewCount(document.id);
    }

    res.status(200).json({
      success: true,
      data: { document },
    });
  } catch (err) {
    next(err);
  }
}

export async function previewDocument(req, res, next) {
  try {
    await streamPdfResponse(req, res, { disposition: 'inline' });
  } catch (err) {
    next(err);
  }
}

export async function downloadDocument(req, res, next) {
  try {
    await streamPdfResponse(req, res, { disposition: 'attachment' });
  } catch (err) {
    next(err);
  }
}

