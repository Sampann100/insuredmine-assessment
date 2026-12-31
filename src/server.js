const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { startScheduler } = require('./schedulers/messageScheduler');
const { startCpuMonitor } = require('./monitors/cpuMonitor');
const { waitForImport } = require('./services/importRunner');
const { clearUploads } = require('./middlewares/upload');

async function start() {
  await connectDB();
  await clearUploads(); // before listen, so no new upload can be affected
  const server = app.listen(env.port, () =>
    console.log(`Server running on port ${env.port} (pid ${process.pid})`)
  );
  const stopScheduler = startScheduler();

  // Graceful shutdown: finish running work, then close the DB.
  let closing = false;
  const shutdown = async () => {
    if (closing) return;
    closing = true;
    setTimeout(() => process.exit(1), 60000).unref(); // never hang forever
    await Promise.all([
      new Promise((resolve) => server.close(resolve)),
      waitForImport(),
      stopScheduler(),
    ]);
    await disconnectDB();
    process.exit(0);
  };

  startCpuMonitor({
    limit: env.cpuLimit,
    intervalMs: env.cpuIntervalMs,
    samples: env.cpuSamples,
    onOverload: (percent) => {
      console.warn(`CPU stayed above ${env.cpuLimit}% (now ${percent.toFixed(1)}%), restarting`);
      shutdown(); // index.js starts a fresh process once this one exits
    },
  });

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
