# ReserveIt

ReserveIt is a table reservation website for one restaurant, built with the MERN stack (MongoDB, Express, React, Node.js) for NETW708.

Customers can see which tables are free at a certain date and time and book one. The restaurant admin manages the tables and confirms or rejects the bookings, so nothing is lost in phone calls or Instagram messages.

## Team

| Name | Role |
|---|---|
| Loay Essam | Backend, Integration and Database |
| Mohamed Elmohen | Frontend |

Our team has two members.

## Features

**Customers**
* Register, log in and log out (JWT)
* See the 5 daily time slots and how many tables are free in each
* Find free tables by date, time and number of guests, filter by section (indoor, outdoor, VIP) and sort by seats
* Book a table with a note
* See their bookings, and edit or cancel them while they are still pending

**Admin (restaurant staff)**
* Add, edit, turn off and delete tables
* See all bookings, filter by date, time, status and section, search by customer, and sort by time
* Confirm or reject pending bookings, and cancel confirmed ones

**Rules the system enforces**
* A table cannot be booked twice in the same slot
* Guests cannot be more than the table's seats
* No bookings in the past or more than 60 days ahead
* Users can only touch their own bookings, and only admins can reach admin routes (401 / 403)

## Project structure

```
ReserveIt/
  backend/
    server.js            start point: connects to MongoDB and starts Express
    app.js               middleware and routes
    config/              env settings, database connection, constants (time slots, sections)
    models/              User, Table, Reservation (Mongoose schemas)
    controllers/         the logic for each route
    routes/              auth, tables, reservations
    middleware/          auth (JWT), cors, logger, error handler
    utils/               HttpError, date helpers
    seed.js              sample data
    smoke-test.js        tests every main feature against the running API
  frontend/
    index.html           the page React runs in
    vite.config.js       Vite settings (runs on port 5173)
    src/main.jsx         start point: router + AuthProvider + App
    src/App.jsx          all the routes (pages) of the website
    src/pages/           Home, Tables, Login, Register, BookTable, MyReservations,
                         AdminDashboard, ManageTables, NotFound
    src/components/      reusable parts: Navbar, RequireAuth, TableCard, ReservationCard,
                         FormInput, StatusBadge, Spinner, Toast, SlotPicker, FreeTables ...
    src/api/             functions that call the backend
    src/context/         AuthContext (logged in user)
    src/hooks/           useApi and useAction (loading and error state)
    src/utils/           validation, dates, formatting
    src/index.css        all the styles (responsive)
    INTEGRATION.md       how the frontend uses the API
  docs/
    DATABASE_DESIGN.md   collections, fields and relationships
    API.md               all endpoints
```

## Pages

| Page | Address | Who |
|---|---|---|
| Home | `/` | Everyone |
| Tables | `/tables` | Everyone |
| Login / Register | `/login`, `/register` | Visitors |
| Book a table | `/book` | Customers |
| My bookings | `/my-reservations` | Customers |
| Bookings dashboard | `/admin` | Admin |
| Manage tables | `/admin/tables` | Admin |

## Setup

You need **Node.js 20.12 or newer** and **MongoDB Community Server** running on `mongodb://127.0.0.1:27017`.

### Backend

```bash
cd backend
npm install
copy .env.example .env      # on Mac/Linux: cp .env.example .env
npm run seed                # adds sample tables, users and bookings
npm start                   # http://localhost:5000
```

In a second terminal, while the server is running:

```bash
cd backend
npm run smoke               # checks all the main features, prints PASS / FAIL
```

### Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev                 # http://localhost:5173
```

### Test accounts (after `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@reserveit.com | Admin1234 |
| Customer | sara@example.com | Customer123 |
| Customer | omar@example.com | Customer123 |

## Tech stack

* **Backend:** Node.js, Express 5, Mongoose 9, jsonwebtoken, bcryptjs
* **Database:** MongoDB
* **Frontend:** React 19 (functional components and hooks), React Router 7, Vite
* **Package manager:** npm (both `package-lock.json` files are included)
