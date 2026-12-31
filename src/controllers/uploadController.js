const fs = require('fs/promises');
const path = require('path');
const { runImport, isImporting } = require('../services/importRunner');

async function uploadFile(req, res) {
  if (!req.file) return res.status(400).json({ error: 'Attach a file in the "file" field' });

  // The file holds personal data. It is deleted before any response is sent,
  // because a pending restart can end the process right after the response.
  const removeFile = () => fs.rm(req.file.path, { force: true });

  if (isImporting()) {
    await removeFile();
    return res.status(409).json({ error: 'Another import is running, try again shortly' });
  }

  let summary;
  try {
    const extension = path.extname(req.file.originalname).toLowerCase();
    summary = await runImport(req.file.path, extension);
  } finally {
    await removeFile();
  }
  res.status(201).json({ message: 'File imported', ...summary });
}

module.exports = { uploadFile };
