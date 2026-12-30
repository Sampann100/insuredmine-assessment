const { Schema, model } = require('mongoose');

// A message is inserted here only when its scheduled time arrives.
const messageSchema = new Schema(
  {
    message: { type: String, required: true },
    // unique: the same scheduled message can never be inserted twice
    scheduledMessageId: {
      type: Schema.Types.ObjectId,
      ref: 'ScheduledMessage',
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

module.exports = model('Message', messageSchema);
