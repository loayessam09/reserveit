const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const HttpError = require('../utils/HttpError');
const { parseDay, checkTimeSlot, todayString } = require('../utils/dates');
const { TIME_SLOTS, ACTIVE_STATUSES, SECTIONS } = require('../config/constants');

const TABLE_SORTS = {
  tableNumber: { tableNumber: 1 },
  '-tableNumber': { tableNumber: -1 },
  seats: { seats: 1, tableNumber: 1 },
  '-seats': { seats: -1, tableNumber: 1 },
};

function getSort(sort) {
  if (!sort) return TABLE_SORTS.tableNumber;
  if (!TABLE_SORTS[sort]) {
    throw new HttpError(400, `sort must be one of: ${Object.keys(TABLE_SORTS).join(', ')}`);
  }
  return TABLE_SORTS[sort];
}

function buildTableFilter(query) {
  const filter = {};

  if (query.section) {
    const section = String(query.section).toLowerCase();
    if (!SECTIONS.includes(section)) {
      throw new HttpError(400, `section must be one of: ${SECTIONS.join(', ')}`);
    }
    filter.section = section;
  }

  const seatsValue = query.guests || query.minSeats;
  if (seatsValue) {
    const seats = Number(seatsValue);
    if (!Number.isInteger(seats) || seats < 1 || seats > 12) {
      throw new HttpError(400, 'Number of guests must be a whole number from 1 to 12');
    }
    filter.seats = { $gte: seats };
  }

  return filter;
}

async function getTables(req, res) {
  const filter = buildTableFilter(req.query);

  const isAdmin = req.user && req.user.role === 'admin';
  if (!(isAdmin && req.query.includeInactive === 'true')) {
    filter.isActive = true;
  }

  const tables = await Table.find(filter).sort(getSort(req.query.sort));
  res.json({ count: tables.length, tables });
}

async function getAvailableTables(req, res) {
  const { date, time } = req.query;
  if (!date || !time) {
    throw new HttpError(400, 'date and time are required');
  }
  const day = parseDay(date);
  checkTimeSlot(time);

  const filter = buildTableFilter(req.query);
  filter.isActive = true;

  const tables = await Table.find(filter).sort(getSort(req.query.sort));

  const busyTableIds = await Reservation.distinct('table', {
    table: { $in: tables.map((t) => t._id) },
    date: day,
    time,
    status: { $in: ACTIVE_STATUSES },
  });
  const busy = new Set(busyTableIds.map((id) => id.toString()));

  const available = tables.filter((t) => !busy.has(t._id.toString()));
  res.json({ date, time, count: available.length, tables: available });
}

async function getSlots(req, res) {
  const date = req.query.date || todayString();
  const day = parseDay(date);

  const filter = buildTableFilter(req.query);
  filter.isActive = true;
  const tables = await Table.find(filter).select('_id');
  const tableIds = tables.map((t) => t._id);

  const booked = await Reservation.aggregate([
    { $match: { table: { $in: tableIds }, date: day, status: { $in: ACTIVE_STATUSES } } },
    { $group: { _id: '$time', count: { $sum: 1 } } },
  ]);
  const bookedPerSlot = {};
  booked.forEach((b) => (bookedPerSlot[b._id] = b.count));

  const slots = TIME_SLOTS.map((time) => ({
    time,
    freeTables: tables.length - (bookedPerSlot[time] || 0),
  }));

  res.json({ date, slots });
}

async function getTable(req, res) {
  const table = await Table.findById(req.params.id);
  if (!table) throw new HttpError(404, 'Table not found');
  res.json({ table });
}

async function createTable(req, res) {
  const { tableNumber, seats, section, isActive } = req.body;
  const table = await Table.create({ tableNumber, seats, section, isActive });
  res.status(201).json({ table });
}

async function updateTable(req, res) {
  const table = await Table.findById(req.params.id);
  if (!table) throw new HttpError(404, 'Table not found');

  const allowed = ['tableNumber', 'seats', 'section', 'isActive'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) table[field] = req.body[field];
  });

  if (table.isModified('seats')) {
    const tooBig = await Reservation.exists({
      table: table._id,
      status: { $in: ACTIVE_STATUSES },
      date: { $gte: parseDay(todayString()) },
      guests: { $gt: table.seats },
    });
    if (tooBig) {
      throw new HttpError(409, 'This table has an upcoming booking with more guests than the new number of seats');
    }
  }

  await table.save();
  res.json({ table });
}

async function deleteTable(req, res) {
  const table = await Table.findById(req.params.id);
  if (!table) throw new HttpError(404, 'Table not found');

  const hasUpcoming = await Reservation.exists({
    table: table._id,
    status: { $in: ACTIVE_STATUSES },
    date: { $gte: parseDay(todayString()) },
  });
  if (hasUpcoming) {
    throw new HttpError(409, 'This table has upcoming bookings. Turn it off (isActive: false) instead of deleting it');
  }

  const removed = await Reservation.deleteMany({ table: table._id });
  await table.deleteOne();

  res.json({ message: 'Table deleted', removedReservations: removed.deletedCount });
}

module.exports = {
  getTables,
  getAvailableTables,
  getSlots,
  getTable,
  createTable,
  updateTable,
  deleteTable,
};
