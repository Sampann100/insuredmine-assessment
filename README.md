# InsuredMine Node.js Assessment

Node.js, Express, MongoDB (Mongoose), worker threads.

## Setup
Requires Node 20+ and MongoDB (local or Atlas).

```bash
npm install
cp .env.example .env   # set MONGO_URI
npm start              # server with auto-restart
```

`npm run dev` reloads on file changes, without the auto-restart parent.

## APIs
A Postman collection is in `postman/collection.json`.

| Method | URL | Description |
|---|---|---|
| GET | `/health` | Server and DB status |
| POST | `/api/upload` | Upload `.csv` / `.xlsx` (form-data field `file`, max 10 MB) |
| GET | `/api/policies/search?username=` | Policies of matching users (partial, case-insensitive, max 20 users) |
| GET | `/api/policies/aggregate?page=&limit=` | Policy count and premium per user |
| POST | `/api/messages` | `{ "message": "Hi", "day": "2027-01-02", "time": "18:30" }` |
| GET | `/api/messages` | Latest 50 scheduled messages and their status |

## Collections
`agents`, `users`, `accounts`, `lobs`, `carriers`, `policies` (policies hold references to the others),
plus `scheduledmessages` (waiting queue) and `messages` (inserted at the scheduled time).

## Design notes
- **Import:** runs in a worker thread with its own DB connection. Records are upserted, so uploading the same file again does not create duplicates. One import runs at a time.
- **CPU restart:** usage of the server process is sampled every 2s, where 100% is one core. After 3 readings in a row at or above 70%, the server finishes running requests and imports, exits, and `index.js` starts a new one. New requests can fail during the few seconds of a restart. Values are configurable in `.env`.
- **Scheduled messages:** stored as pending in MongoDB, so they survive restarts. Overdue ones are processed at startup.

## Assumptions
- "username" is the `firstname` column.
- A user is identified by email + first name, because emails repeat in the sample sheet.
- `day` is a date (`YYYY-MM-DD`), `time` is 24-hour, timezone is IST (`TIMEZONE_OFFSET`).
- APIs have no authentication, as it was not part of the task.
# insuredmine-assessment
