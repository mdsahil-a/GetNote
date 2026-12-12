import * as documentService from '../services/documentService.js';

export async function uploadDocument(req, res, next) {
  try {
    const file = req.file;

    const document = await documentService.createDocumentWithPdf({
      title: req.body.title,
      description: req.body.description,
      subject: req.body.subject,
      subjectCode: req.body.subjectCode,
      branch: req.body.branch,
      semester: req.body.semester,
      year: req.body.year,
      academicYear: req.body.academicYear || req.body.examYear,
      resourceType: req.body.resourceType || req.body.kind,
      documentType: req.body.documentType || req.body.examType || req.body.noteCategory,
      regulation: req.body.regulation,
      examMonth: req.body.examMonth,
      pages: req.body.pages,
      tags: req.body.tags,
      uploadedBy: req.user.id,
      fileData: {
        fileName: file.originalname,
        originalName: file.originalname,
        fileType: file.mimetype || 'application/pdf',
        fileSize: file.size ?? file.buffer.length,
        pdfBuffer: file.buffer,
      },
    });

    res.status(201).json({
      success: true,
      message: 'PDF uploaded and published successfully.',
      data: { document },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyUploads(req, res, next) {
  try {
    const documents = await documentService.getUserUploads(req.user.id);
    res.status(200).json({
      success: true,
      data: { documents },
    });
  } catch (err) {
    next(err);
  }
}
