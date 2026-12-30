const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    dob: Date,
    address: String,
    city: String,
    state: String,
    zipCode: String, // String, so leading zeros are kept
    phone: String,
    email: { type: String, trim: true, lowercase: true },
    gender: String,
    userType: String,
  },
  { timestamps: true }
);

// Emails repeat in the sheet, so a user is identified by email + name.
userSchema.index({ email: 1, firstName: 1 }, { unique: true });
// For search by username.
userSchema.index({ firstName: 1 });

module.exports = model('User', userSchema);
