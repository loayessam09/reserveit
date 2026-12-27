# ReserveIt API

Base URL: `http://localhost:5000/api`

All bodies are JSON. Routes marked **Customer** or **Admin** need the header:

```
Authorization: Bearer <token>
```

You get the token from register or login.

## Status codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Invalid input (wrong format, missing field, failed validation) |
| 401 | Not logged in, or the token is wrong or expired |
| 403 | Logged in but not allowed (customer on an admin route, or someone else's booking) |
| 404 | Not found |
| 409 | Conflict (table already booked, email already used, wrong status change) |
| 500 | Server error |

Errors always look like `{ "message": "..." }`. Validation errors also have `errors`, with one message for each field:

```json
{ "message": "Some fields are not valid", "errors": { "seats": "A table can have at most 12 seats" } }
```

## General

| Method | Route | Access | Description |
|---|---|---|---|
| GET | / (no /api) | Public | `{ message }` to show the API is running |
| GET | /health | Public | `{ status: "ok" }` |
| GET | /config | Public | `{ timeSlots, sections }` for dropdowns |

## Auth `/api/auth`

| Method | Route | Access | Body | Returns |
|---|---|---|---|---|
| POST | /register | Public | `name, email, password, phone?` | 201 `{ token, user }` |
| POST | /login | Public | `email, password` | `{ token, user }` |
| POST | /logout | Public | none | `{ message }` (the frontend deletes the token) |
| GET | /me | Customer/Admin | none | `{ user }` |
| PATCH | /me | Customer/Admin | `name?, phone?` | `{ user }` |

## Tables `/api/tables`

| Method | Route | Access | Description |
|---|---|---|---|
| GET | / | Public | List active tables. Query: `section`, `minSeats`, `sort` (`tableNumber`, `-tableNumber`, `seats`, `-seats`). Admin can add `includeInactive=true` |
| GET | /available | Public | Free tables in one slot. Query: `date` (YYYY-MM-DD, required), `time` (required), `guests`, `section`, `sort` |
| GET | /slots | Public | Each time slot with the number of free tables. Query: `date`, `guests`, `section` |
| GET | /:id | Public | One table |
| POST | / | Admin | Add table. Body: `tableNumber, seats, section, isActive?` |
| PUT / PATCH | /:id | Admin | Edit any of `tableNumber, seats, section, isActive` |
| DELETE | /:id | Admin | Delete (409 if it has upcoming bookings) |

## Reservations `/api/reservations`

| Method | Route | Access | Description |
|---|---|---|---|
| POST | / | Customer | Book. Body: `table, date, time, guests, note?`. Starts as `pending` |
| GET | /my | Customer | Own bookings. Query: `status`, `sort` (`time`, `-time`, `created`, `-created`) |
| GET | /:id | Owner or Admin | One booking with table and customer |
| PUT / PATCH | /:id | Owner | Edit `table, date, time, guests, note` while pending |
| PATCH | /:id/cancel | Owner | Cancel while pending |
| GET | / | Admin | All bookings. Query: `date`, `time`, `status`, `section`, `search` (customer name or email), `sort` |
| PATCH | /:id/status | Admin | Body `{ status }`. pending to confirmed/rejected, confirmed to cancelled |
| DELETE | /:id | Admin | Delete a booking |

## Example: booking a table

```http
POST /api/reservations
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{ "table": "6750b2...", "date": "2026-12-05", "time": "19:00", "guests": 3, "note": "Birthday" }
```

```json
201
{
  "reservation": {
    "_id": "6750c3...",
    "customer": "6750a1...",
    "table": { "_id": "6750b2...", "tableNumber": 3, "seats": 4, "section": "indoor", "isActive": true },
    "date": "2026-12-05T00:00:00.000Z",
    "time": "19:00",
    "guests": 3,
    "note": "Birthday",
    "status": "pending"
  }
}
```

Booking the same table again at the same time:

```json
409
{ "message": "Table 3 is already booked on 2026-12-05 at 19:00" }
```
