# Development stage
FROM node:24-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install all dependencies (including devDependencies)
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Accept DATABASE_URL as build argument
ARG DATABASE_URL

# Generate Prisma Client using the provided DATABASE_URL
RUN DATABASE_URL=${DATABASE_URL} npx prisma generate

# Expose port
EXPOSE 3000

# Generate Prisma Client on startup (in case volumes overwrite it)
# Start the application in watch mode
CMD sh -c "npx prisma generate && pnpm run start:dev"

