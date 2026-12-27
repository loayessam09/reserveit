# Frontend integration guide (for Mohamed)

This folder has the code that connects the React app to our backend. You don't need to write any `fetch` calls yourself. Import a function from `src/api/` and call it.

```
frontend/
  .env.example            -> copy to .env (has the API address)
  src/api/client.js       -> sends every request, adds the token, turns errors into ApiError
  src/api/auth.js         -> register, login, logout, getMe, updateMe
  src/api/tables.js       -> tables, free tables, time slots (admin: add/edit/delete)
  src/api/reservations.js -> book, edit, cancel, my bookings (admin: all bookings, confirm/reject, delete)
  src/context/AuthContext.jsx -> who is logged in, login(), register(), logout()
  src/hooks/useApi.js     -> useApi (load data with loading/error) and useAction (forms and buttons)
```

## 1. Setup

Create the Vite React app inside this `frontend` folder. Vite will say the folder is not empty, choose **Ignore files and continue**. Our `src/api`, `src/context` and `src/hooks` folders stay as they are.

```bash
cd frontend
npm create vite@latest . -- --template react
npm install
npm install react-router-dom
copy .env.example .env      # on Mac/Linux: cp .env.example .env
npm run dev                 # opens on http://localhost:5173
```

The backend must be running too (`cd backend` then `npm start`). It runs on port 5000 and only accepts requests from `http://localhost:5173`. If Vite opens on another port, tell me so I change `CLIENT_URL` in the backend `.env`.

In `main.jsx`, wrap the app with the provider:

```jsx
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
```

## 2. Who is logged in

```jsx
import { useAuth } from '../context/AuthContext';

const { user, isLoggedIn, isAdmin, checking, login, register, logout } = useAuth();
```

* `user` is `{ _id, name, email, phone, role }` or `null`
* `checking` is `true` for a moment when the page first loads (we check the saved token). Show a loader while it is true.
* The token is saved in localStorage, so the user stays logged in after a refresh.
* If the token expires, the user is logged out by itself.

### Protected pages

```jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children, adminOnly = false }) {
  const { isLoggedIn, isAdmin, checking } = useAuth();
  if (checking) return <p>Loading...</p>;
  if (!isLoggedIn) return <Navigate to="/login" />;
  if (adminOnly && !isAdmin) return <Navigate to="/" />;
  return children;
}

// <Route path="/my-reservations" element={<RequireAuth><MyReservations /></RequireAuth>} />
// <Route path="/admin" element={<RequireAuth adminOnly><AdminDashboard /></RequireAuth>} />
```

## 3. Errors

Every API function throws an `ApiError` when something fails:

* `err.message` is a sentence you can show to the user, like "Table 4 is already booked on 2026-12-05 at 19:00"
* `err.errors` has one message per field when the form has invalid data, like `{ seats: "A table can have at most 12 seats" }`. Show it under the matching input.
* `err.status` is the HTTP code (400, 401, 403, 404, 409, or 0 when the server is not running)

## 4. Examples

### Login form

```jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'admin' ? '/admin' : '/book');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      {error && <p className="error">{error}</p>}
      <button disabled={loading}>{loading ? 'Logging in...' : 'Log in'}</button>
    </form>
  );
}
```

Register works the same way with `register({ name, email, password, phone })`. Password rules: at least 8 characters with a letter and a number. Phone is optional and must be an Egyptian mobile number like 01012345678.

### Booking page (the main flow)

1. User picks a **date** and **number of guests**
2. `getSlots({ date, guests })` shows the 5 time slots and how many tables are free in each
3. User picks a **time**, and you can let them pick a **section**
4. `getAvailableTables({ date, time, guests, section, sort: 'seats' })` lists the free tables
5. User picks a table, then `createReservation({ table: table._id, date, time, guests, note })`

```jsx
import { useState } from 'react';
import { useApi, useAction } from '../hooks/useApi';
import { getAvailableTables } from '../api/tables';
import { createReservation } from '../api/reservations';

function FreeTables({ date, time, guests, section }) {
  const { data, loading, error } = useApi(
    () => getAvailableTables({ date, time, guests, section, sort: 'seats' }),
    [date, time, guests, section]
  );
  const booking = useAction(createReservation);
  const [done, setDone] = useState('');

  async function book(table) {
    try {
      await booking.run({ table: table._id, date, time, guests });
      setDone(`Table ${table.tableNumber} booked. Waiting for the restaurant to confirm.`);
    } catch (err) {
      // booking.error is set, shown below
    }
  }

  if (loading) return <p>Loading tables...</p>;
  if (error) return <p className="error">{error.message}</p>;
  if (data.count === 0) return <p>No free tables at this time, try another time.</p>;

  return (
    <div>
      {done && <p className="success">{done}</p>}
      {booking.error && <p className="error">{booking.error.message}</p>}
      {data.tables.map((t) => (
        <div key={t._id}>
          Table {t.tableNumber}, {t.seats} seats, {t.section}
          <button disabled={booking.loading} onClick={() => book(t)}>Book</button>
        </div>
      ))}
    </div>
  );
}
```

For the time dropdown and the section filter, use `getConfig()`, which returns `{ timeSlots, sections }`, instead of writing the values by hand.

### My Reservations page

```jsx
const { data, loading, error, reload } = useApi(() => getMyReservations({ sort: '-time' }), []);

// each reservation: { _id, date, time, guests, note, status, table: { tableNumber, seats, section } }
// show formatDate(r.date) from api/client.js, it gives "Sat, 5 Dec 2026"

async function cancel(id) {
  await cancelReservation(id);
  reload();
}
```

* Show **Edit** and **Cancel** buttons only when `status === 'pending'`. The backend refuses both for confirmed bookings.
* To edit: `updateReservation(id, { date, time, guests, note, table })`. Send only what changed. When you fill the date input, use `toDayString(r.date)`.

### Admin dashboard

```jsx
const [filters, setFilters] = useState({ date: '', status: 'pending', sort: 'time', search: '' });
const { data, loading, error, reload } = useApi(() => getAllReservations(filters), [filters]);

// each reservation also has customer: { name, email, phone }

await setReservationStatus(id, 'confirmed');  // or 'rejected'
reload();
```

* Pending can become **confirmed** or **rejected**. Confirmed can become **cancelled**.
* Filters: `date`, `time`, `status`, `section`, `search` (customer name or email), `sort` (`time`, `-time`, `created`, `-created`). Empty values are ignored.

### Manage tables (admin)

```jsx
const { data, reload } = useApi(() => getTables({ includeInactive: true, sort: 'tableNumber' }), []);

await createTable({ tableNumber: 13, seats: 4, section: 'outdoor' });
await updateTable(id, { seats: 6 });
await updateTable(id, { isActive: false });   // turn off instead of deleting
await deleteTable(id);
```

Deleting a table with upcoming bookings gives a 409 error with a message telling the admin to turn it off instead. Show `err.message`.

## 5. Test accounts

After `npm run seed` in the backend:

| Role | Email | Password |
|---|---|---|
| Admin | admin@reserveit.com | Admin1234 |
| Customer | sara@example.com | Customer123 |
| Customer | omar@example.com | Customer123 |

The full list of endpoints is in `docs/API.md`.
