import * as documentService from '../services/documentService.js';

export async function getSavedDocuments(req, res, next) {
  try {
    const documents = await documentService.getSavedDocumentsForUser(req.user.id);
    res.status(200).json({
      success: true,
      data: {
        documents,
        savedDocumentIds: documents.map((d) => d.id),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function saveDocument(req, res, next) {
  try {
    const savedDocumentIds = await documentService.saveDocumentForUser(
      req.user.id,
      req.params.documentId,
    );
    res.status(200).json({
      success: true,
      message: 'Document saved.',
      data: { savedDocumentIds },
    });
  } catch (err) {
    next(err);
  }
}

export async function removeSavedDocument(req, res, next) {
  try {
    const savedDocumentIds = await documentService.removeSavedDocumentForUser(
      req.user.id,
      req.params.documentId,
    );
    res.status(200).json({
      success: true,
      message: 'Removed from Saved.',
      data: { savedDocumentIds },
    });
  } catch (err) {
    next(err);
  }
}

