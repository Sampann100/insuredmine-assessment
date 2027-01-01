const fs = require('fs/promises');
const path = require('path');
const multer = require('multer');

const uploadDir = path.join(__dirname, '../../uploads');

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (['.csv', '.xlsx'].includes(extension)) return cb(null, true);
    const error = new Error('Only .csv and .xlsx files are allowed');
    error.status = 400;
    cb(error);
  },
}).single('file');

// Gives multer errors (too large, wrong field) a 400 status.
module.exports = (req, res, next) =>
  upload(req, res, (err) => {
    if (err) err.status = err.status || 400;
    next(err);
  });

// Removes files left behind if the process stopped during an upload.
module.exports.clearUploads = async () => {
  await fs.mkdir(uploadDir, { recursive: true });
  const names = await fs.readdir(uploadDir);
  await Promise.all(names.map((name) => fs.rm(path.join(uploadDir, name), { force: true })));
};
