# Banking API

A RESTful banking API built with [NestJS](https://nestjs.com/) for managing customers, accounts, and money transfers.

## Features

- **Customer Management**: Create and manage customers
- **Account Management**: Create accounts with initial deposits, check balances, and view transaction history
- **Money Transfers**: Transfer money between accounts with idempotency support
- **Account Locking**: Lock/unlock accounts and customers for security
- **Comments**: Add internal comments to accounts and customers
- **Queue Processing**: Asynchronous transfer processing using BullMQ (production mode)
- **Database Transactions**: ACID-compliant operations using Prisma
- **Type Safety**: Full TypeScript support with Zod validation

## Tech Stack

- **Framework**: NestJS
- **Database**: PostgreSQL with Prisma ORM
- **Queue**: BullMQ with Redis
- **Validation**: Zod
- **Testing**: Jest with Supertest

## Prerequisites

- Node.js (v20 or higher)
- pnpm
- PostgreSQL
- Redis (for production queue processing)

## Installation

```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm run prisma:generate

# Copy environment file
cp .env.example .env
```

## Environment Variables

Create a `.env` file with the following variables:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/banking_db"
REDIS_URL="redis://localhost:6379"
PORT=3000
NODE_ENV=development
```

## Database Setup

```bash
# Run migrations
pnpm run prisma:migrate

# Seed database (optional)
pnpm run prisma:seed
```

## Running the Application

```bash
# Development mode (with hot reload)
pnpm run start:dev

# Production mode
pnpm run start:prod

# Debug mode
pnpm run start:debug
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Customers

- `GET /customers` - List all customers
- `GET /customers/:id` - Get customer details with accounts
- `POST /customers/:id/comments` - Add comment to customer
- `POST /customers/:id/locks` - Lock customer accounts
- `DELETE /customers/:id/locks` - Unlock customer accounts

### Accounts

- `POST /accounts` - Create account with initial deposit
- `GET /accounts/:id/balance` - Get account balance
- `GET /accounts/:id/transfers` - Get transfer history
- `POST /accounts/:id/comments` - Add comment to account
- `POST /accounts/:id/locks` - Lock account
- `DELETE /accounts/:id/locks` - Unlock account

### Transfers

- `POST /transfers` - Create money transfer
  - Requires `idempotency-key` header
  - Body: `{ fromAccountId, toAccountId, amount, description? }`

### Health Check

- `GET /health` - Health check endpoint

## Testing

```bash
# Run unit tests
pnpm run test

# Run e2e tests
pnpm run test:e2e

# Run tests with coverage
pnpm run test:cov

# Watch mode
pnpm run test:watch
```

## Development

```bash
# Format code
pnpm run format

# Lint code
pnpm run lint

# Build for production
pnpm run build
```

## Project Structure

```
src/
├── modules/
│   ├── accounts/          # Account management module
│   ├── customers/         # Customer management module
│   └── transfers/         # Transfer processing module
├── common/
│   └── infra/
│       └── persistence/   # Shared persistence layer
└── config/                # Configuration files
```

## Architecture

The project follows a modular architecture with:

- **Domain Layer**: Business logic and entities
- **Application Layer**: Use cases and services
- **Infrastructure Layer**: HTTP controllers, persistence, queues
- **Repository Pattern**: Abstracted data access layer

## Docker

```bash
# Start services (PostgreSQL, Redis)
docker-compose up -d

# Stop services
docker-compose down
```

## Notes

- In test mode (`NODE_ENV=test`), transfers are processed synchronously
- In production mode, transfers are queued and processed asynchronously
- All transfer operations require an `idempotency-key` header to prevent duplicate transactions
- Account and customer locks prevent transfers from/to locked entities

## License

UNLICENSED
