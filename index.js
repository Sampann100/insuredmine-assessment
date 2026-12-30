// Entry point. The primary process only keeps the server process alive:
// when the server exits (for example after high CPU), a new one is started.
const cluster = require('cluster');

if (!cluster.isPrimary) {
  require('./src/server');
} else {
  let stopping = false;
  let quickFailures = 0;

  const startServer = () => {
    const startedAt = Date.now();
    cluster.fork().on('exit', (code) => {
      if (stopping) return process.exit(code || 0);

      // Stop retrying if the server keeps failing at startup (e.g. MongoDB is down).
      quickFailures = code !== 0 && Date.now() - startedAt < 10000 ? quickFailures + 1 : 0;
      if (quickFailures >= 5) {
        console.error('Server failed 5 times in a row, giving up');
        process.exit(1);
      }
      console.log('Restarting server...');
      setTimeout(startServer, 1000);
    });
  };

  const stop = () => {
    stopping = true;
    const workers = Object.values(cluster.workers);
    if (!workers.length) process.exit(0);
    workers.forEach((worker) => worker.process.kill('SIGTERM'));
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  startServer();
}
