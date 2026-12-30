const { Schema, model } = require('mongoose');

const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

const policySchema = new Schema(
  {
    policyNumber: { type: String, required: true, unique: true, trim: true },
    startDate: Date,
    endDate: Date,
    premiumAmount: Number,
    policyType: String,
    lobId: ref('Lob'),
    carrierId: ref('Carrier'),
    userId: { ...ref('User'), index: true },
    agentId: { type: Schema.Types.ObjectId, ref: 'Agent' },
    accountId: { type: Schema.Types.ObjectId, ref: 'Account' },
  },
  { timestamps: true }
);

module.exports = model('Policy', policySchema);
