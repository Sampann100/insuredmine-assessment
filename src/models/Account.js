const { Schema, model } = require('mongoose');

const accountSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

accountSchema.index({ name: 1, userId: 1 }, { unique: true });

module.exports = model('Account', accountSchema);
