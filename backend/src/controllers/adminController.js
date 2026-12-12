import * as documentService from '../services/documentService.js';

export async function getAllAdminDocuments(req, res, next) {
  try {
    const result = await documentService.listAdminDocuments({
      status: req.query.status,
      resourceType: req.query.resourceType,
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

export async function deleteDocument(req, res, next) {
  try {
    const { deletedId } = await documentService.deleteAdminDocument(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Document and associated PDF deleted.',
      data: { deletedId },
    });
  } catch (err) {
    next(err);
  }
}
