# Quote Analysis Backend

Production-grade Node.js/TypeScript backend implementing **Clean Architecture** with Express.js, Prisma ORM, and FastAPI integration for quote analysis workflows.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client / Postman                         │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│  Middleware: Request ID → Logging → Validation → Error Handler  │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌───────────────────────────────────────────────────┐
│               Express Router                       │
│  GET /quotes · GET /quotes/:id · POST /quotes     │
│  POST /quotes/:id/analyze · PATCH /quotes/:id/status │
└──────────────────────────┬────────────────────────┘
                           │
                           ▼
┌───────────────────────────────────────────────────┐
│        Controllers (HTTP I/O only)                 │
│  Parse request → Call service → Format response    │
└──────────────────────────┬────────────────────────┘
                           │
                           ▼
┌───────────────────────────────────────────────────┐
│        Services (Business Logic)                   │
│  Status transitions · Orchestration · Mapping      │
├──────────────────┬────────────────────────────────┤
│  Repository Layer │    FastAPI Service             │
│  (Prisma ORM)     │    (Axios + 3x Retry)         │
└──────────┬───────┘    └───────┬───────────────────┘
           │                    │
           ▼                    ▼
    ┌──────────┐      ┌──────────────────┐
    │  SQLite   │      │  FastAPI Service  │
    │  Database │      │  (or Mock)        │
    └──────────┘      └──────────────────┘
```

---

## Folder Structure

```
src/
├── config/              # Environment, Logger, Axios, Database
│   ├── env.ts
│   ├── logger.ts
│   ├── axios.ts
│   └── database.ts
├── constants/           # HTTP status codes, error messages, app constants
├── controllers/         # Thin HTTP layer (request → service → response)
├── docs/                # Swagger/OpenAPI specification
├── interfaces/          # Repository & service abstractions
├── middleware/           # Request ID, Logging, Error handling
├── models/              # Domain model placeholders
├── prisma/              # Schema, migrations, seed
├── repositories/        # Database access via Prisma
├── routes/              # Route definitions with validation
├── services/            # Business logic, FastAPI integration
├── types/               # TypeScript types and DTOs
├── utils/               # Error classes, retry, async handler, response builders
├── validators/          # Zod schemas and validation middleware
├── app.ts               # Express app factory
└── server.ts            # Server bootstrap with graceful shutdown
```

---

## API Endpoints

| Method | Endpoint                    | Description              | Status Codes       |
|--------|-----------------------------|--------------------------|-------------------|
| GET    | `/api/v1/quotes`            | List quotes (paginated)  | 200, 422, 500     |
| GET    | `/api/v1/quotes/:id`        | Get quote by ID          | 200, 404, 422, 500|
| POST   | `/api/v1/quotes`            | Create new quote         | 201, 422, 500     |
| POST   | `/api/v1/quotes/:id/analyze`| Trigger quote analysis   | 201, 404, 503, 500|
| PATCH  | `/api/v1/quotes/:id/status` | Update quote status      | 200, 404, 409, 422|

### Query Parameters (GET /quotes)

| Param     | Type    | Default    | Description                  |
|-----------|---------|------------|------------------------------|
| page      | number  | 1          | Page number                  |
| limit     | number  | 10         | Items per page (max 100)     |
| search    | string  | —          | Search customer/project      |
| status    | enum    | —          | Filter by status             |
| sortBy    | enum    | createdAt  | Sort field                   |
| sortOrder | enum    | desc       | Sort direction (asc/desc)    |

---

## Installation

### Prerequisites

- Node.js ≥ 20.0.0
- npm ≥ 9.0.0
- Docker & Docker Compose (optional)

### Setup

```bash
# Clone the repository
git clone <repo-url>
cd backend

# Install dependencies
npm install

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Start development server
npm run dev
```

The server starts at `http://localhost:3000`.

---

## Running

### Development

```bash
npm run dev          # Hot-reload dev server
```

### Production

```bash
npm run build        # Compile TypeScript
npm start            # Run compiled JS
```

---

## Docker

```bash
# Build and start all services
docker-compose up --build

# Stop services
docker-compose down

# View logs
docker-compose logs -f api
```

Services:
- **API**: `http://localhost:3000`
- **FastAPI Mock**: `http://localhost:8000`

---

## Swagger

Access the interactive API documentation at:

```
http://localhost:3000/api-docs
```

---

## Testing

```bash
# Run all tests with coverage
npm test

# Watch mode
npm run test:watch
```

Current coverage: **95.58% statements**, **40 tests passing**.

---

## Environment Variables

| Variable               | Default                    | Description                    |
|------------------------|----------------------------|--------------------------------|
| NODE_ENV               | development                | Environment                    |
| PORT                   | 3000                       | Server port                    |
| DATABASE_URL           | file:./dev.db              | Prisma database URL            |
| FASTAPI_BASE_URL       | http://localhost:8000      | FastAPI service URL            |
| FASTAPI_TIMEOUT        | 5000                       | FastAPI request timeout (ms)   |
| FASTAPI_RETRY_ATTEMPTS | 3                          | Number of retry attempts       |
| LOG_LEVEL              | info                       | Winston log level              |
| LOG_DIR                | logs                       | Log files directory            |

---

## Postman

Import the collection from `postman/collection.json`.

The collection includes:
- All 5 API endpoints
- Error scenario requests (validation, not found, conflict)
- Automated test scripts
- Auto-saved `quoteId` variable for chained requests

---

## Health Check

```
GET http://localhost:3000/health
```

Returns server status, uptime, and environment.

---

## License

MIT
