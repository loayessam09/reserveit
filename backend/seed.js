const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('./config/db');
const User = require('./models/User');
const Table = require('./models/Table');
const Reservation = require('./models/Reservation');

function dayFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

async function seed() {
  await connectDB(env.MONGO_URI);

  await Promise.all([User.deleteMany({}), Table.deleteMany({}), Reservation.deleteMany({})]);
  await Promise.all([User.syncIndexes(), Table.syncIndexes(), Reservation.syncIndexes()]);

  const admin = await User.create({
    name: 'Restaurant Admin',
    email: 'admin@reserveit.com',
    password: 'Admin1234',
    phone: '01000000000',
    role: 'admin',
  });
  const sara = await User.create({
    name: 'Sara Ahmed',
    email: 'sara@example.com',
    password: 'Customer123',
    phone: '01012345678',
  });
  const omar = await User.create({
    name: 'Omar Khaled',
    email: 'omar@example.com',
    password: 'Customer123',
    phone: '01198765432',
  });

  const tables = await Table.insertMany([
    { tableNumber: 1, seats: 2, section: 'indoor' },
    { tableNumber: 2, seats: 2, section: 'indoor' },
    { tableNumber: 3, seats: 4, section: 'indoor' },
    { tableNumber: 4, seats: 4, section: 'indoor' },
    { tableNumber: 5, seats: 6, section: 'indoor' },
    { tableNumber: 6, seats: 2, section: 'outdoor' },
    { tableNumber: 7, seats: 4, section: 'outdoor' },
    { tableNumber: 8, seats: 4, section: 'outdoor' },
    { tableNumber: 9, seats: 8, section: 'outdoor' },
    { tableNumber: 10, seats: 4, section: 'vip' },
    { tableNumber: 11, seats: 10, section: 'vip' },
    { tableNumber: 12, seats: 6, section: 'indoor', isActive: false },
  ]);
  const byNumber = {};
  tables.forEach((t) => (byNumber[t.tableNumber] = t));

  const day = (n) => new Date(`${dayFromToday(n)}T00:00:00.000Z`);

  await Reservation.insertMany([
    { customer: sara._id, table: byNumber[3]._id, date: day(1), time: '19:00', guests: 3, note: 'Birthday dinner', status: 'confirmed' },
    { customer: sara._id, table: byNumber[10]._id, date: day(5), time: '21:00', guests: 4, status: 'pending' },
    { customer: omar._id, table: byNumber[7]._id, date: day(1), time: '19:00', guests: 4, status: 'pending' },
    { customer: omar._id, table: byNumber[9]._id, date: day(2), time: '15:00', guests: 7, note: 'Family lunch', status: 'confirmed' },
    { customer: omar._id, table: byNumber[1]._id, date: day(3), time: '13:00', guests: 2, status: 'cancelled' },
    { customer: sara._id, table: byNumber[6]._id, date: day(-3), time: '17:00', guests: 2, status: 'confirmed' },
  ]);

  console.log('Sample data added:');
  console.log(`  admin:    ${admin.email} / Admin1234`);
  console.log(`  customer: ${sara.email} / Customer123`);
  console.log(`  customer: ${omar.email} / Customer123`);
  console.log(`  ${tables.length} tables, 6 reservations`);

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
