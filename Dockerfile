FROM node:24-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy .env for Prisma
COPY .env ./

# Copy everything else
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Expose port
EXPOSE 3000

# Run migrations, seed, and start in dev mode with hot reload
CMD sh -c "pnpm run prisma:migrate && pnpm run prisma:seed && pnpm run start:dev"
