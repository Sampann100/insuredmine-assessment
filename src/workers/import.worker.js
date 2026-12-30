// Runs in a separate thread, so parsing and inserting never block the API.
const { workerData, parentPort } = require('worker_threads');
const { connectDB, disconnectDB } = require('../config/db');
const { readRows } = require('../services/fileReader');
const { importRows } = require('../services/importData');

(async () => {
  try {
    await connectDB();
    const rows = await readRows(workerData.filePath, workerData.extension);
    parentPort.postMessage({ summary: await importRows(rows) });
  } catch (err) {
    parentPort.postMessage({ error: err.message });
  } finally {
    await disconnectDB();
  }
})();
