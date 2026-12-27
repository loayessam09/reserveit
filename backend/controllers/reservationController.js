const mongoose = require('mongoose');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const HttpError = require('../utils/HttpError');
const { parseDay, checkTimeSlot, checkBookingWindow, toDayString } = require('../utils/dates');
const { ACTIVE_STATUSES, RESERVATION_STATUSES } = require('../config/constants');

const CUSTOMER_FIELDS = 'name email phone';

const RESERVATION_SORTS = {
  time: { date: 1, time: 1 },
  '-time': { date: -1, time: -1 },
  created: { createdAt: 1 },
  '-created': { createdAt: -1 },
};

function getSort(sort, fallback) {
  if (!sort) return RESERVATION_SORTS[fallback];
  if (!RESERVATION_SORTS[sort]) {
    throw new HttpError(400, `sort must be one of: ${Object.keys(RESERVATION_SORTS).join(', ')}`);
  }
  return RESERVATION_SORTS[sort];
}

function checkStatusFilter(status) {
  if (status && !RESERVATION_STATUSES.includes(status)) {
    throw new HttpError(400, `status must be one of: ${RESERVATION_STATUSES.join(', ')}`);
  }
}

async function checkBooking({ tableId, date, time, guests, customerId, excludeId }) {
  if (!tableId || !date || !time || guests === undefined) {
    throw new HttpError(400, 'table, date, time and guests are required');
  }
  if (!mongoose.isValidObjectId(tableId)) {
    throw new HttpError(400, 'Table id is not valid');
  }

  const day = parseDay(date);
  checkTimeSlot(time);
  checkBookingWindow(date, time);

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    throw new HttpError(400, 'Guests must be a whole number, 1 or more');
  }

  const table = await Table.findById(tableId);
  if (!table) throw new HttpError(404, 'Table not found');
  if (!table.isActive) throw new HttpError(409, 'This table is not available right now');
  if (guestCount > table.seats) {
    throw new HttpError(409, `Table ${table.tableNumber} has only ${table.seats} seats`);
  }

  const notThisOne = excludeId ? { _id: { $ne: excludeId } } : {};

  const tableTaken = await Reservation.exists({
    ...notThisOne,
    table: table._id,
    date: day,
    time,
    status: { $in: ACTIVE_STATUSES },
  });
  if (tableTaken) {
    throw new HttpError(409, `Table ${table.tableNumber} is already booked on ${date} at ${time}`);
  }

  const customerBusy = await Reservation.exists({
    ...notThisOne,
    customer: customerId,
    date: day,
    time,
    status: { $in: ACTIVE_STATUSES },
  });
  if (customerBusy) {
    throw new HttpError(409, `You already have a booking on ${date} at ${time}`);
  }

  return { table, day, guestCount };
}

async function findReservationFor(user, id) {
  const reservation = await Reservation.findById(id)
    .populate('table')
    .populate('customer', CUSTOMER_FIELDS);
  if (!reservation) throw new HttpError(404, 'Reservation not found');

  const isOwner = reservation.customer && reservation.customer._id.equals(user._id);
  if (!isOwner && user.role !== 'admin') {
    throw new HttpError(403, 'This reservation belongs to another user');
  }
  return { reservation, isOwner };
}

async function createReservation(req, res) {
  const { table: tableId, date, time, guests, note } = req.body;

  const { table, day, guestCount } = await checkBooking({
    tableId,
    date,
    time,
    guests,
    customerId: req.user._id,
  });

  const reservation = await Reservation.create({
    customer: req.user._id,
    table: table._id,
    date: day,
    time,
    guests: guestCount,
    note,
  });

  await reservation.populate('table');
  res.status(201).json({ reservation });
}

async function getMyReservations(req, res) {
  checkStatusFilter(req.query.status);

  const filter = { customer: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const reservations = await Reservation.find(filter)
    .populate('table')
    .sort(getSort(req.query.sort, '-time'));

  res.json({ count: reservations.length, reservations });
}

async function getAllReservations(req, res) {
  const { date, status, section, search } = req.query;
  checkStatusFilter(status);

  const filter = {};
  if (date) filter.date = parseDay(date);
  if (status) filter.status = status;
  if (req.query.time) {
    checkTimeSlot(req.query.time);
    filter.time = req.query.time;
  }

  if (section) {
    const tables = await Table.find({ section: String(section).toLowerCase() }).select('_id');
    filter.table = { $in: tables.map((t) => t._id) };
  }

  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safe, 'i');
    const User = mongoose.model('User');
    const users = await User.find({ $or: [{ name: regex }, { email: regex }] }).select('_id');
    filter.customer = { $in: users.map((u) => u._id) };
  }

  const reservations = await Reservation.find(filter)
    .populate('table')
    .populate('customer', CUSTOMER_FIELDS)
    .sort(getSort(req.query.sort, 'time'));

  res.json({ count: reservations.length, reservations });
}

async function getReservation(req, res) {
  const { reservation } = await findReservationFor(req.user, req.params.id);
  res.json({ reservation });
}

async function updateReservation(req, res) {
  const { reservation, isOwner } = await findReservationFor(req.user, req.params.id);

  if (!isOwner) throw new HttpError(403, 'Only the customer who made this booking can edit it');
  if (reservation.status !== 'pending') {
    throw new HttpError(409, `You cannot edit a booking that is ${reservation.status}`);
  }

  const tableId = req.body.table !== undefined ? req.body.table : reservation.table._id.toString();
  const date = req.body.date !== undefined ? req.body.date : toDayString(reservation.date);
  const time = req.body.time !== undefined ? req.body.time : reservation.time;
  const guests = req.body.guests !== undefined ? req.body.guests : reservation.guests;

  const { table, day, guestCount } = await checkBooking({
    tableId,
    date,
    time,
    guests,
    customerId: req.user._id,
    excludeId: reservation._id,
  });

  reservation.table = table._id;
  reservation.date = day;
  reservation.time = time;
  reservation.guests = guestCount;
  if (req.body.note !== undefined) reservation.note = req.body.note;

  await reservation.save();
  await reservation.populate('table');
  res.json({ reservation });
}

async function cancelReservation(req, res) {
  const { reservation, isOwner } = await findReservationFor(req.user, req.params.id);

  if (!isOwner) throw new HttpError(403, 'Only the customer who made this booking can cancel it');
  if (reservation.status !== 'pending') {
    throw new HttpError(409, `You cannot cancel a booking that is ${reservation.status}. Please call the restaurant`);
  }

  reservation.status = 'cancelled';
  await reservation.save();
  res.json({ reservation });
}

async function updateStatus(req, res) {
  const { status } = req.body;
  const allowedMoves = {
    pending: ['confirmed', 'rejected'],
    confirmed: ['cancelled'],
  };

  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new HttpError(404, 'Reservation not found');

  const canMoveTo = allowedMoves[reservation.status] || [];
  if (!canMoveTo.includes(status)) {
    throw new HttpError(
      409,
      canMoveTo.length
        ? `A ${reservation.status} booking can only be changed to: ${canMoveTo.join(', ')}`
        : `A ${reservation.status} booking cannot be changed`
    );
  }

  reservation.status = status;
  await reservation.save();
  await reservation.populate('table');
  await reservation.populate('customer', CUSTOMER_FIELDS);
  res.json({ reservation });
}

async function deleteReservation(req, res) {
  const reservation = await Reservation.findByIdAndDelete(req.params.id);
  if (!reservation) throw new HttpError(404, 'Reservation not found');
  res.json({ message: 'Reservation deleted' });
}

module.exports = {
  createReservation,
  getMyReservations,
  getAllReservations,
  getReservation,
  updateReservation,
  cancelReservation,
  updateStatus,
  deleteReservation,
};
