const HttpError = require('./HttpError');
const { TIME_SLOTS, MAX_DAYS_AHEAD } = require('../config/constants');

function parseDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, 'Date must be in the format YYYY-MM-DD');
  }
  const day = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, 'Date is not a real date');
  }
  return day;
}

function checkTimeSlot(time) {
  if (!TIME_SLOTS.includes(time)) {
    throw new HttpError(400, `Time must be one of: ${TIME_SLOTS.join(', ')}`);
  }
}

function checkBookingWindow(dayString, time) {
  const start = new Date(`${dayString}T${time}:00`);
  const now = new Date();
  if (start <= now) {
    throw new HttpError(400, 'You cannot book a time that has already passed');
  }
  const limit = new Date(now.getTime() + MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000);
  if (start > limit) {
    throw new HttpError(400, `You can only book up to ${MAX_DAYS_AHEAD} days ahead`);
  }
}

function toDayString(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

module.exports = { parseDay, checkTimeSlot, checkBookingWindow, toDayString, todayString };
