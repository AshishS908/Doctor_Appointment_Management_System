# Doctor Appointment Management System

A basic backend API for registering patients and doctors, logging in, and managing doctor appointments.

## Backend setup

1. Install Node.js and make sure MongoDB is running.
2. Open a terminal in the `backend` folder and install packages:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and set your MongoDB connection string and a private JWT secret.
4. Start the API:

   ```bash
   npm run dev
   OR
   node src/server.js
   OR
   npm start
   ```

The API runs at `http://localhost:5000` by default.

## Main endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a patient or doctor |
| POST | `/api/auth/login` | Log in and receive a JWT |
| GET | `/api/doctors` | List doctors |
| POST | `/api/appointments` | Book an appointment (patient login required) |
| GET | `/api/appointments` | List your appointments (login required) |
| PATCH | `/api/appointments/:id/reschedule` | Reschedule your appointment (patient login required) |
| PATCH | `/api/appointments/:id/cancel` | Cancel your appointment (login required) |

For protected endpoints, send the login token in the request header as `Authorization: Bearer <token>`. Appointment dates should be future date/time values, for example `2030-05-20T10:00:00.000Z`.

### Example request bodies

Register a patient:

```json
{
  "name": "Sam",
  "email": "sam@example.com",
  "password": "secret123",
  "role": "patient"
}
```

For a doctor account, set `"role": "doctor"`. Log in with the same email and password to receive a token. Use that token for booking and managing appointments.

Book an appointment:

```json
{
  "doctorId": "ID_FROM_THE_DOCTOR_LIST",
  "appointmentDate": "2030-05-20T10:00:00.000Z"
}
```

The same doctor cannot be booked twice for the exact same date and time. The API returns `409` if that slot is already taken.
