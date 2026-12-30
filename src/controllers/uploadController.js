const fs = require('fs/promises');
const path = require('path');
const { runImport, isImporting } = require('../services/importRunner');

async function uploadFile(req, res) {
  if (!req.file) return res.status(400).json({ error: 'Attach a file in the "file" field' });
  try {
    if (isImporting()) {
      return res.status(409).json({ error: 'Another import is running, try again shortly' });
    }
    const extension = path.extname(req.file.originalname).toLowerCase();
    const summary = await runImport(req.file.path, extension);
    res.status(201).json({ message: 'File imported', ...summary });
  } finally {
    await fs.rm(req.file.path, { force: true }); // the file holds personal data
  }
}

module.exports = { uploadFile };
