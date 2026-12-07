# School Portal

A React and Node.js application for administrators to register teachers and assign them to classes. The application is written in TypeScript and uses PostgreSQL. It opens on the Classes screen.

## Run locally

Install Docker Desktop with Linux containers, or Docker Engine with the Compose plugin. Start Docker and run this command from the repository root.

```sh
docker compose up --build
```

Wait for `School Portal listening on port 3001` in the application logs. Open the [local portal](http://localhost:8080). The API is served by the same application. Try the [teachers endpoint](http://localhost:8080/api/teachers) or the [classes endpoint](http://localhost:8080/api/classes). Both return `{"data":[]}` on a fresh database.

Compose starts PostgreSQL, waits for its health check, builds the React frontend, and serves its production files and the API through Express. At application startup, the migration runner applies pending SQL files in order and records them in `schema_migrations`. Restarting preserves existing records in the `school_data` named volume. Use `docker compose down` to stop the services and keep that data.

| Local setting | Default | Purpose |
|---|---|---|
| `APP_PORT` | `8080` | Host port for the portal and API |
| `DB_PORT` | `5433` | Host port for PostgreSQL |
| `DATABASE_URL` | `postgres://school:school@127.0.0.1:5433/school` | Connection used by the host-side API and test runners |

Compose binds both published ports to loopback. Its internal database address is `db:5432`. To change the host ports, set `APP_PORT` or `DB_PORT` in a root `.env` file before starting Compose. If using a different database port for development or testing, set `DATABASE_URL` in the terminal running npm as well. The supplied credentials are local development defaults.

### Development with hot reload

Use Node.js 20.19 or newer in the 20.x line, or Node.js 22.12 or later, and npm. From the repository root:

```sh
npm ci
docker compose up -d db
```

Run `npm run dev:api` and `npm run dev:web` in separate terminals. Open the URL printed by Vite, normally [localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the [development API](http://localhost:3001/api/teachers). For a production build outside Docker, run `npm run build` followed by `npm start`.

## Database design

A teacher may have zero or one form class. Every class must have exactly one registered form teacher.

```mermaid
erDiagram
    TEACHERS ||--o| CLASSES : "is form teacher of"
    TEACHERS {
        integer id PK
        text name
        text subject
        text email UK
        text contact_number
    }
    CLASSES {
        integer id PK
        text level
        text name
        integer form_teacher_id FK, UK
    }
```

All diagrammed fields are required. The API resolves `teacherEmail` to a teacher ID when a class is created. The non-null foreign key prevents missing teachers. Its unique constraint allows only one concurrent assignment to succeed. Listing classes joins the teacher record to return the current form teacher's name. Normalized teacher emails are unique, while different people can share a display name. See the [schema migration](api/migrations/001_school.sql).

## API contract

Send POST requests with `Content-Type: application/json`. Successful creates return HTTP 201 with an empty response body. List endpoints return HTTP 200 with a `data` array, in insertion-ID order.

**Register a teacher** — `POST /api/teachers`

```json
{"name":"Mary","subject":"Mathematics","email":"teachermary@gmail.com","contactNumber":"68129414"}
```

**List teachers** — `GET /api/teachers`

```json
{"data":[{"name":"Mary","subject":"Mathematics","email":"teachermary@gmail.com","contactNumber":"68129414"}]}
```

**Create a class** — `POST /api/classes`

```json
{"level":"Primary 1","name":"Class 1A","teacherEmail":"teachermary@gmail.com"}
```

**List classes** — `GET /api/classes`

```json
{"data":[{"level":"Primary 1","name":"Class 1A","formTeacher":{"name":"Mary"}}]}
```

**Dropdown extension.** `GET /api/teachers?availableForClass=true` returns the same teacher fields, filtered to teachers without a class assignment. Plain `GET /api/teachers` always returns the full list.

Errors use a meaningful JSON message, for example `{"error":"This teacher is already assigned to a class."}`. Invalid JSON, invalid fields, and unknown teacher emails return 400. Duplicate emails and previously assigned form teachers return 409. Unsupported POST content types return 415 and oversized JSON bodies return 413.

## Design decisions and assumptions

- The four screens follow the supplied Figma screenshots. The two lists start empty. Each populated list numbers its rows in the UI. **Back** abandons edits, and ordinary saves return to the relevant list.
- Adding a teacher from the class dropdown preserves the class draft. Successful registration returns to that draft with the new teacher selected. Back from this detour restores the draft without adding a teacher. When all teachers are assigned, the dropdown explains the situation and offers the same registration link.
- Class levels run from Primary 1 to Primary 6. Subject choices are English Language, Mother Tongue Language, Mathematics, Science, Art, Music, Physical Education, Social Studies, and Character and Citizenship Education.
- Names are trimmed and email addresses are trimmed and lowercased. Work contact numbers accept eight digits or two groups of four digits separated by one space. They are stored and returned as eight-character strings and displayed in two groups. The contact validation message states the accepted format.
- The brief specifies only the successful POST status, so both create endpoints return empty bodies. Display names and class names can repeat. The picker shows email alongside duplicate teacher names.
- Login and access control are outside the exercise. The local web and API URLs above are the evaluation targets. There is no public deployment.

## Verification

With Node.js and npm installed, run these commands in the repository root. Ensure PostgreSQL is healthy before starting the tests (`docker compose ps`).

```sh
npm ci
docker compose up -d --wait db
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

The API tests start a server on a random loopback port and check the assignment examples, JSON shapes, validation, email and phone normalization, and concurrent class assignment. The browser tests use the compiled React app and real API. Both suites create isolated PostgreSQL schemas and remove them on completion. The database user running the tests needs permission to create schemas. With Google Chrome already installed, set `BROWSER_CHANNEL=chrome` in your terminal to use it for the browser suite.

For a manual review:

1. Open Classes on a fresh database. Choose **Add Class**, select **Primary 1**, and enter **Class 1A**.
2. Open **Form Teacher**, choose **Add a teacher**, and try submitting an invalid email or short phone number. Correct the fields and register Mary using the example request values.
3. Confirm the class draft still contains its level and name and that Mary is selected. Save and refresh. The class table should show **Primary 1**, **Class 1A**, and **Mary**.
4. Open Teachers and confirm Mary's subject, email, and formatted contact. Start another class and confirm the picker explains that no form teachers are available.

## Repository layout

- `api/` contains the Express endpoints, PostgreSQL queries, schema migrations, and integration tests.
- `web/` contains the React screens and Vite configuration.
- `shared/` contains TypeScript contracts, form choices, and validation used by both applications.
- `e2e/` contains the browser acceptance tests.

Update this README when setup commands, configuration defaults, endpoints, assumptions, or hosting change. Update the ERD alongside any migration that changes the diagrammed schema.
