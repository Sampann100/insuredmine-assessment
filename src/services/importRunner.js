const path = require('path');
const { Worker } = require('worker_threads');

let current = null; // the running import, if any

function runImport(filePath, extension) {
  current = new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, '../workers/import.worker.js'), {
      workerData: { filePath, extension },
    });
    let outcome;
    worker.on('message', (message) => { outcome = message; });
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (outcome?.summary) return resolve(outcome.summary);
      const error = new Error(outcome?.error || `Import worker stopped with code ${code}`);
      error.status = outcome?.status || 500;
      reject(error);
    });
  }).finally(() => { current = null; });
  return current;
}

const isImporting = () => current !== null;
// Used at shutdown so a restart does not cut an import in half.
const waitForImport = () => (current ? current.catch(() => {}) : Promise.resolve());

module.exports = { runImport, isImporting, waitForImport };
