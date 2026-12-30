const router = require('express').Router();
const upload = require('../middlewares/upload');
const { uploadFile } = require('../controllers/uploadController');
const { searchByUsername, aggregateByUser } = require('../controllers/policyController');
const { scheduleMessage, listMessages } = require('../controllers/messageController');

router.post('/upload', upload, uploadFile);
router.get('/policies/search', searchByUsername);
router.get('/policies/aggregate', aggregateByUser);
router.post('/messages', scheduleMessage);
router.get('/messages', listMessages);

module.exports = router;
