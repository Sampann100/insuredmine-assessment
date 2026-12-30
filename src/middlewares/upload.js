const path = require('path');
const multer = require('multer');

const upload = multer({
  dest: path.join(__dirname, '../../uploads'),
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
