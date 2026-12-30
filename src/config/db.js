const mongoose = require('mongoose');
const { mongoUri } = require('./env');

// Used by the server and, later, by the import worker (each thread needs its own connection).
const connectDB = () => mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
const disconnectDB = () => mongoose.disconnect();

module.exports = { connectDB, disconnectDB };
