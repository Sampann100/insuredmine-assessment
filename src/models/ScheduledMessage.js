const { Schema, model } = require('mongoose');

// Waiting queue: kept in the DB so a server restart does not lose it.
const scheduledMessageSchema = new Schema(
  {
    message: { type: String, required: true, trim: true },
    runAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'processing', 'done'], default: 'pending' },
    claimedAt: Date,
  },
  { timestamps: true }
);

scheduledMessageSchema.index({ status: 1, runAt: 1 });

module.exports = model('ScheduledMessage', scheduledMessageSchema);
