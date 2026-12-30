const ScheduledMessage = require('../models/ScheduledMessage');
const { parseSchedule } = require('../services/parseSchedule');

async function scheduleMessage(req, res) {
  const { message, day, time } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: '"message" is required' });
  }
  const runAt = parseSchedule(day, time);
  if (!runAt) {
    return res.status(400).json({ error: '"day" must be YYYY-MM-DD and "time" must be HH:mm' });
  }
  if (runAt <= new Date()) {
    return res.status(400).json({ error: 'The given day and time are in the past' });
  }

  const job = await ScheduledMessage.create({ message, runAt });
  res.status(202).json({ id: job._id, status: job.status, runAt: job.runAt });
}

async function listMessages(req, res) {
  const jobs = await ScheduledMessage.find().sort({ runAt: -1 }).limit(50).lean();
  res.json(jobs);
}

module.exports = { scheduleMessage, listMessages };
