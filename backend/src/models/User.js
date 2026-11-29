const mongoose = require('mongoose');
const { CURRENCIES } = require('../constants');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true },
  currency: { type: String, enum: CURRENCIES, default: 'INR' },
  // Incremented on password change, which signs out older tokens.
  tokenVersion: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
