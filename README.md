# Construction Planner MVP

A production-ready MVP that generates and manages step-by-step project plans for DIY and professional construction projects.

## Features

- **Deterministic step plan generator** from JSON templates with a rules engine
- **API endpoints**: Generate plans, persist projects, retrieve project details
- **React web app** with wizard interface and plan visualization
- **Docker support** for easy deployment
- **TypeScript** throughout with strict type checking
- **PostgreSQL** database with migrations
- **Testing** with Vitest

## Tech Stack

### Backend
- Node.js 20+ with Express
- TypeScript with strict mode
- PostgreSQL with pg driver
- Zod for validation
- node-pg-migrate for database migrations

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- TanStack Query for data fetching
- Zustand for state management
- React Router for navigation
- Tailwind CSS for styling

### DevOps
- Docker & Docker Compose
- ESLint + Prettier
- Vitest for testing

## Quick Start with Docker

1. **Clone and start the application:**
   ```bash
   git clone <repository-url>
   cd construction_planner
   docker compose up --build
   ```

2. **Access the application:**
   - Web app: http://localhost:5173
   - API health check: http://localhost:3000/api/health
   - Database: localhost:5432 (postgres/dev)

3. **Run database migrations:**
   ```bash
   docker compose exec server pnpm run migrate:up
   ```

### Development with Docker PostgreSQL Only

If you want to run only PostgreSQL in Docker and develop locally:

```bash
# Start only PostgreSQL
docker compose -f docker-compose.dev.yml up db

# Then run server and web locally
pnpm run dev
```

## Development Setup (Without Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL 16+
- pnpm (recommended package manager)

### Backend Setup
```bash
cd server
pnpm install
cp env.example .env
# Edit .env with your database URL
pnpm run migrate:up
pnpm run seed:templates
pnpm run dev
```

### Frontend Setup
```bash
cd web
pnpm install
pnpm run dev
```

### Database Setup
```bash
# Create database
createdb construction_planner

# Run migrations
cd server
pnpm run migrate:up
pnpm run seed:templates
```

## API Usage

### Generate a Plan
```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "category": "paint",
    "interior": true,
    "substrate": "plaster",
    "area_m2": 42,
    "ceiling": true,
    "has_old_paint": true
  }'
```

### Save a Project
```bash
curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Paint Project",
    "context": { "category": "paint", "area_m2": 42 },
    "plan": { "steps": [...], "totals": { "durationH": 7.56, "cost": 132.6 } }
  }'
```

### Get a Project
```bash
curl http://localhost:3000/api/projects/{project-id}
```

## Project Structure

```
construction_planner/
├── server/                 # Backend API
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── migrations/    # Database migrations
│   │   └── index.ts       # Server entry point
│   └── package.json
├── web/                   # Frontend React app
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/        # Page components
│   │   ├── api/          # API client
│   │   └── store/        # State management
│   └── package.json
├── shared/                # Shared TypeScript types
│   └── types.ts
├── docker/               # Docker configuration
│   ├── Dockerfile.server
│   ├── Dockerfile.web
│   └── nginx.conf
└── docker-compose.yml
```

## Available Scripts

### Server Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run migrate:up` - Run database migrations
- `npm run seed:templates` - Seed template data
- `npm test` - Run tests
- `npm run lint` - Run ESLint

### Web Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm test` - Run tests
- `npm run lint` - Run ESLint

## Testing

Run tests for both server and web:
```bash
# Server tests
cd server && pnpm test

# Web tests
cd web && pnpm test

# All tests
pnpm run test
```

## Linting and Formatting

```bash
# Lint all packages
pnpm run lint

# Fix linting issues
pnpm run lint:fix

# Format code
pnpm run format
```

## Database Schema

### Projects Table
- `id` (UUID, Primary Key)
- `title` (TEXT)
- `context` (JSONB)
- `created_at` (TIMESTAMPTZ)

### Steps Table
- `id` (UUID, Primary Key)
- `project_id` (UUID, Foreign Key)
- `title` (TEXT)
- `description` (TEXT)
- `depends_on` (TEXT[])
- `skill_level` (TEXT)
- `mode` (TEXT)
- `materials` (JSONB)
- `tools` (JSONB)
- `estimates` (JSONB)
- `checks` (JSONB)
- `metadata` (JSONB)
- `order_index` (INT)

### Templates Table
- `id` (TEXT, Primary Key)
- `applies_if` (JSONB)
- `body` (JSONB)

## Template System

The system includes three pre-seeded templates:

1. **Paint Room** - Interior painting with masking, patching, priming, and painting
2. **Lay Laminate** - Laminate flooring installation with acclimation, underlay, installation, and trim
3. **Bathroom Mini** - Small bathroom renovation with demolition, waterproofing, tiling, and grouting

Templates use expression evaluation for dynamic calculations based on project area and context.

## Security Features

- Safe expression evaluator (only arithmetic operations)
- Input validation with Zod schemas
- SQL injection protection with parameterized queries
- CORS configuration
- TypeScript strict mode

## Production Considerations

- Environment variable configuration
- Database connection pooling
- Error handling and logging
- Health check endpoints
- Docker multi-stage builds
- Nginx reverse proxy for production

## Future Enhancements

- Background job processing with pg-boss
- Material cost enrichment
- "Hire a Pro" overlay for professional services
- Project progress tracking
- Photo uploads and documentation
- Advanced scheduling and resource management
