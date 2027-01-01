// Runs in a separate thread, so parsing and inserting never block the API.
const { workerData, parentPort } = require('worker_threads');
const { connectDB, disconnectDB } = require('../config/db');
const { readRows } = require('../services/fileReader');
const { importRows } = require('../services/importData');

// A file that cannot be parsed is the user's mistake, not the server's.
const readFile = () =>
  readRows(workerData.filePath, workerData.extension).catch((err) => {
    err.message = `Could not read the file: ${err.message}`;
    err.status = 422;
    throw err;
  });

async function run() {
  try {
    await connectDB();
    const summary = await importRows(await readFile());
    parentPort.postMessage({ summary });
  } catch (err) {
    parentPort.postMessage({ error: err.message, status: err.status || 500 });
  } finally {
    // A failed disconnect must not turn a finished import into an error.
    await disconnectDB().catch((err) => console.error('Worker disconnect failed:', err.message));
  }
}

run();
