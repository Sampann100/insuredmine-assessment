const ScheduledMessage = require('../models/ScheduledMessage');
const Message = require('../models/Message');

const STALE_MS = 60 * 1000;

async function processDueMessages() {
  // A job stuck in "processing" means the server stopped midway: retry it.
  await ScheduledMessage.updateMany(
    { status: 'processing', claimedAt: { $lt: new Date(Date.now() - STALE_MS) } },
    { status: 'pending' }
  );

  for (;;) {
    // Claiming is atomic, so one job is never picked twice.
    const job = await ScheduledMessage.findOneAndUpdate(
      { status: 'pending', runAt: { $lte: new Date() } },
      { status: 'processing', claimedAt: new Date() },
      { sort: { runAt: 1 }, returnDocument: 'after' }
    );
    if (!job) return;

    // Upsert keeps a retry from inserting the same message twice.
    await Message.updateOne(
      { scheduledMessageId: job._id },
      { $setOnInsert: { message: job.message } },
      { upsert: true }
    );
    await ScheduledMessage.updateOne({ _id: job._id }, { status: 'done' });
  }
}

function startScheduler(intervalMs = 1000) {
  let running = null;
  const timer = setInterval(() => {
    if (running) return;
    running = processDueMessages()
      .catch((err) => console.error('Scheduler error:', err.message))
      .finally(() => { running = null; });
  }, intervalMs);

  return async () => {
    clearInterval(timer);
    await running;
  };
}

module.exports = { startScheduler };
