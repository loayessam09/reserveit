# ReserveIt Database Design

Database: MongoDB, name `reserveit`, accessed with Mongoose.

There are three collections: **users**, **tables** and **reservations**. A reservation links one user (the customer) to one table at one date and time.

```
 users                     reservations                    tables
 ---------                 ------------------              ----------
 _id  <---------------+    _id                        +--> _id
 name                 +--- customer (ObjectId)        |    tableNumber
 email (unique)            table (ObjectId) ----------+    seats
 password (hashed)         date                            section
 phone                     time                            isActive
 role                      guests
 createdAt                 note
 updatedAt                 status
                           createdAt
                           updatedAt

 one user  -> many reservations
 one table -> many reservations (but only one active per date and time)
```

## users

| Field | Type | Rules |
|---|---|---|
| _id | ObjectId | made by MongoDB |
| name | String | required, 2 to 50 characters, trimmed |
| email | String | required, unique, stored in lowercase, must look like an email |
| password | String | required, at least 8 characters with a letter and a number, stored as a bcrypt hash, never returned by the API |
| phone | String | optional, Egyptian mobile number (11 digits starting with 010, 011, 012 or 015) |
| role | String | `customer` or `admin`, default `customer` |
| createdAt, updatedAt | Date | added by Mongoose (timestamps) |

People who sign up are always customers. The admin account is created by the seed script.

## tables

| Field | Type | Rules |
|---|---|---|
| _id | ObjectId | made by MongoDB |
| tableNumber | Number | required, unique, whole number, 1 or more |
| seats | Number | required, whole number from 1 to 12 |
| section | String | required, `indoor`, `outdoor` or `vip` |
| isActive | Boolean | default `true`. The admin sets it to `false` to take a table out of use without deleting it |
| createdAt, updatedAt | Date | timestamps |

## reservations

| Field | Type | Rules |
|---|---|---|
| _id | ObjectId | made by MongoDB |
| customer | ObjectId | required, **references users** |
| table | ObjectId | required, **references tables** |
| date | Date | required, the day of the booking stored at 00:00 UTC |
| time | String | required, one of the slots `13:00`, `15:00`, `17:00`, `19:00`, `21:00` (each slot is 2 hours) |
| guests | Number | required, whole number from 1 to 12, and not more than the table's seats |
| note | String | optional, up to 200 characters |
| status | String | `pending`, `confirmed`, `rejected` or `cancelled`, default `pending` |
| createdAt, updatedAt | Date | timestamps |

Indexes:
* `{ table, date, time }` to quickly check if a table is free in a slot
* `{ customer, date }` to load a customer's bookings

## Relationships and why we used references

* **users to reservations (one to many):** a reservation stores the customer's `_id`. We use a reference and not an embedded document because a user's name or phone can change and we want one copy of it. The API uses `populate('customer')` to show the customer's name, email and phone on the admin dashboard.
* **tables to reservations (one to many):** a reservation stores the table's `_id`. Tables are managed on their own (the admin adds, edits and turns them off), so they live in their own collection. The API uses `populate('table')` to show the table number, seats and section.

## Rules the backend checks (beyond the schema)

* A table cannot have two **pending or confirmed** reservations on the same date and time. Rejected and cancelled ones free the table again.
* A customer cannot hold two tables at the same date and time.
* Guests cannot be more than the table's seats, and the table must be active.
* Bookings must be in the future and at most 60 days ahead.
* Customers can only edit or cancel their own bookings, and only while they are pending.
* Status changes by the admin: pending to confirmed or rejected, confirmed to cancelled.
* A table with upcoming bookings cannot be deleted. When a table is deleted, its old bookings are deleted with it, so no reservation points to a missing table.
* A table's seats cannot be lowered below the guests of an upcoming booking on it.

## Example documents

```json
// users
{ "_id": "6750a1...", "name": "Sara Ahmed", "email": "sara@example.com",
  "password": "$2b$10$...", "phone": "01012345678", "role": "customer" }

// tables
{ "_id": "6750b2...", "tableNumber": 3, "seats": 4, "section": "indoor", "isActive": true }

// reservations
{ "_id": "6750c3...", "customer": "6750a1...", "table": "6750b2...",
  "date": "2026-12-05T00:00:00.000Z", "time": "19:00", "guests": 3,
  "note": "Birthday dinner", "status": "confirmed" }
```
