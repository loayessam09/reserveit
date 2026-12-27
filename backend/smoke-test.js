const BASE = process.env.API_URL || 'http://127.0.0.1:5000/api';

let passed = 0;
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch (err) {
    data = null;
  }
  return { status: res.status, data };
}

function check(name, condition, extra) {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL  ${name}`, extra !== undefined ? JSON.stringify(extra) : '');
  }
}

function dayFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

async function run() {
  console.log(`Testing ${BASE}\n`);
  const email = `test${Date.now()}@example.com`;
  const date = dayFromToday(10);

  console.log('Auth');
  let r = await call('POST', '/auth/register', { body: { name: 'Test User', email, password: 'short' } });
  check('weak password is rejected (400)', r.status === 400, r);

  r = await call('POST', '/auth/register', { body: { name: 'Test User', email: 'not-an-email', password: 'Password123' } });
  check('bad email is rejected (400)', r.status === 400, r);

  r = await call('POST', '/auth/register', { body: { name: 'Test User', email, password: 'Password123', phone: '01011112222' } });
  check('register works (201) and returns a token', r.status === 201 && r.data.token, r);
  check('password is not sent back', r.data.user && r.data.user.password === undefined, r.data);
  check('new user is a customer', r.data.user && r.data.user.role === 'customer', r.data);

  r = await call('POST', '/auth/register', { body: { name: 'Again', email, password: 'Password123' } });
  check('same email twice is rejected (409)', r.status === 409, r);

  r = await call('POST', '/auth/login', { body: { email, password: 'WrongPass1' } });
  check('wrong password is rejected (401)', r.status === 401, r);

  r = await call('POST', '/auth/login', { body: { email, password: 'Password123' } });
  check('login works and returns a token', r.status === 200 && r.data.token, r);
  const userToken = r.data.token;

  r = await call('POST', '/auth/login', { body: { email: 'admin@reserveit.com', password: 'Admin1234' } });
  check('admin login works (run npm run seed first)', r.status === 200 && r.data.user.role === 'admin', r);
  const adminToken = r.data.token;

  r = await call('GET', '/auth/me');
  check('protected route without token is rejected (401)', r.status === 401, r);

  r = await call('GET', '/auth/me', { token: 'not.a.real.token' });
  check('protected route with a fake token is rejected (401)', r.status === 401, r);

  r = await call('GET', '/auth/me', { token: userToken });
  check('GET /auth/me returns the user', r.status === 200 && r.data.user.email === email, r);

  console.log('\nTables');
  r = await call('GET', '/tables');
  check('anyone can list tables', r.status === 200 && Array.isArray(r.data.tables), r);
  check('inactive tables are hidden from customers', r.data.tables.every((t) => t.isActive), r.data);

  r = await call('GET', '/tables?section=outdoor&minSeats=4&sort=-seats');
  const seats = (r.data.tables || []).map((t) => t.seats);
  check('filter by section and seats, sort by seats', r.status === 200 && r.data.tables.every((t) => t.section === 'outdoor' && t.seats >= 4) && seats.join() === [...seats].sort((a, b) => b - a).join(), r.data);

  r = await call('GET', '/tables?section=rooftop');
  check('unknown section is rejected (400)', r.status === 400, r);

  r = await call('POST', '/tables', { token: userToken, body: { tableNumber: 500, seats: 4, section: 'indoor' } });
  check('customer cannot add a table (403)', r.status === 403, r);

  const tableNumber = 900 + Math.floor(Math.random() * 99);
  r = await call('POST', '/tables', { token: adminToken, body: { tableNumber, seats: 15, section: 'indoor' } });
  check('mongoose validation error returns 400 with field messages', r.status === 400 && r.data.errors && r.data.errors.seats, r);

  r = await call('POST', '/tables', { token: adminToken, body: { tableNumber, seats: 4, section: 'outdoor' } });
  check('admin adds a table (201)', r.status === 201, r);
  const tableId = r.data.table && r.data.table._id;

  r = await call('POST', '/tables', { token: adminToken, body: { tableNumber, seats: 4, section: 'outdoor' } });
  check('duplicate table number is rejected (409)', r.status === 409, r);

  r = await call('PATCH', `/tables/${tableId}`, { token: adminToken, body: { seats: 6 } });
  check('admin edits a table', r.status === 200 && r.data.table.seats === 6, r);

  r = await call('GET', '/tables/123');
  check('invalid id is rejected (400)', r.status === 400, r);

  r = await call('GET', '/tables/64b000000000000000000000');
  check('missing table returns 404', r.status === 404, r);

  r = await call('GET', `/tables/slots?date=${date}`);
  check('slots list works', r.status === 200 && r.data.slots.length === 5, r);

  r = await call('GET', `/tables/available?date=${date}&time=19:00&guests=5&section=outdoor`);
  check('our new table shows as available', r.status === 200 && r.data.tables.some((t) => t._id === tableId), r);

  console.log('\nReservations');
  r = await call('POST', '/reservations', { body: { table: tableId, date, time: '19:00', guests: 2 } });
  check('booking without login is rejected (401)', r.status === 401, r);

  r = await call('POST', '/reservations', { token: userToken, body: { table: tableId, date, time: '19:30', guests: 2 } });
  check('time that is not a slot is rejected (400)', r.status === 400, r);

  r = await call('POST', '/reservations', { token: userToken, body: { table: tableId, date: dayFromToday(-1), time: '19:00', guests: 2 } });
  check('booking in the past is rejected (400)', r.status === 400, r);

  r = await call('POST', '/reservations', { token: userToken, body: { table: tableId, date, time: '19:00', guests: 9 } });
  check('more guests than seats is rejected (409)', r.status === 409, r);

  r = await call('POST', '/reservations', { token: userToken, body: { table: tableId, date, time: '19:00', guests: 3, note: 'Window seat please' } });
  check('customer books a table (201, pending)', r.status === 201 && r.data.reservation.status === 'pending', r);
  const reservationId = r.data.reservation && r.data.reservation._id;

  r = await call('POST', '/reservations', { token: adminToken, body: { table: tableId, date, time: '19:00', guests: 2 } });
  check('same table, same date and time is rejected (409)', r.status === 409, r);

  r = await call('GET', `/tables/available?date=${date}&time=19:00`);
  check('booked table no longer shows as available', r.status === 200 && !r.data.tables.some((t) => t._id === tableId), r);

  r = await call('PATCH', `/reservations/${reservationId}`, { token: userToken, body: { guests: 4, time: '21:00' } });
  check('customer edits a pending booking', r.status === 200 && r.data.reservation.guests === 4 && r.data.reservation.time === '21:00', r);

  r = await call('GET', '/reservations/my', { token: userToken });
  check('customer sees their bookings', r.status === 200 && r.data.reservations.some((x) => x._id === reservationId), r);

  r = await call('GET', '/reservations', { token: userToken });
  check('customer cannot see all bookings (403)', r.status === 403, r);

  r = await call('GET', `/reservations?date=${date}&status=pending&sort=time`, { token: adminToken });
  check('admin filters bookings by date and status', r.status === 200 && r.data.reservations.some((x) => x._id === reservationId), r);

  r = await call('PATCH', `/reservations/${reservationId}/status`, { token: adminToken, body: { status: 'confirmed' } });
  check('admin confirms a booking', r.status === 200 && r.data.reservation.status === 'confirmed', r);

  r = await call('PATCH', `/reservations/${reservationId}`, { token: userToken, body: { guests: 2 } });
  check('customer cannot edit a confirmed booking (409)', r.status === 409, r);

  r = await call('PATCH', `/reservations/${reservationId}/cancel`, { token: userToken });
  check('customer cannot cancel a confirmed booking (409)', r.status === 409, r);

  r = await call('DELETE', `/tables/${tableId}`, { token: adminToken });
  check('table with upcoming bookings cannot be deleted (409)', r.status === 409, r);

  r = await call('POST', '/reservations', { token: userToken, body: { table: tableId, date, time: '13:00', guests: 2 } });
  const secondId = r.data.reservation && r.data.reservation._id;
  r = await call('PATCH', `/reservations/${secondId}/cancel`, { token: userToken });
  check('customer cancels a pending booking', r.status === 200 && r.data.reservation.status === 'cancelled', r);

  console.log('\nClean up');
  r = await call('DELETE', `/reservations/${reservationId}`, { token: adminToken });
  check('admin deletes a booking', r.status === 200, r);

  r = await call('DELETE', `/tables/${tableId}`, { token: adminToken });
  check('admin deletes the test table', r.status === 200, r);

  r = await call('GET', '/does-not-exist');
  check('unknown route returns 404', r.status === 404, r);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

run().catch((err) => {
  console.error('\nCould not reach the API at ' + BASE);
  console.error('Keep "npm start" running in one terminal and run "npm run smoke" in a second terminal.');
  console.error(err.message);
  process.exit(1);
});
