require('dotenv').config({ quiet: true });

// Fail fast: without these the app must not start.
const missing = ['MONGO_URI'].filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing environment variables: ${missing.join(', ')} (see .env.example)`);
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGO_URI,
  cpuLimit: Number(process.env.CPU_LIMIT) || 70, // percent of one core
  cpuIntervalMs: Number(process.env.CPU_INTERVAL_MS) || 2000,
  cpuSamples: Number(process.env.CPU_SAMPLES) || 3, // consecutive high readings needed
  timezoneOffset: process.env.TIMEZONE_OFFSET || '+05:30', // used for scheduled messages
};
