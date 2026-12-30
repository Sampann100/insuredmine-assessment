const { timezoneOffset } = require('../config/env');

// day = "YYYY-MM-DD", time = "HH:mm" (24 hour). Returns a Date, or null if invalid.
function parseSchedule(day, time) {
  if (typeof day !== 'string' || typeof time !== 'string') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;

  // new Date() silently turns 30 Feb into March, so check the day survives a round trip.
  const calendar = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(calendar.getTime()) || calendar.toISOString().slice(0, 10) !== day) return null;

  return new Date(`${day}T${time}:00${timezoneOffset}`);
}

module.exports = { parseSchedule };
