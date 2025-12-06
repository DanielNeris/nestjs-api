import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/infra/persistence/prisma.service';

export let app: INestApplication;
export let prisma: PrismaService;

export async function setupTestApp() {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();
  prisma = moduleFixture.get<PrismaService>(PrismaService);

  await app.init();

  return { app, prisma };
}

export async function teardownTestApp() {
  if (prisma) {
    await prisma.transaction.deleteMany();
    await prisma.accountLock.deleteMany();
    await prisma.accountComment.deleteMany();
    await prisma.account.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.$disconnect();
  }
  if (app) {
    await app.close();
  }
}

export function getRequest() {
  return request(app.getHttpServer() as unknown as string);
}

export async function seedPredefinedCustomers() {
  await prisma.customer.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, name: 'Arisha Barron' },
  });
  await prisma.customer.upsert({
    where: { id: 2 },
    update: {},
    create: { id: 2, name: 'Branden Gibson' },
  });
  await prisma.customer.upsert({
    where: { id: 3 },
    update: {},
    create: { id: 3, name: 'Rhonda Church' },
  });
  await prisma.customer.upsert({
    where: { id: 4 },
    update: {},
    create: { id: 4, name: 'Georgina Hazel' },
  });

  // Reset the sequence to the maximum ID to avoid conflicts when creating new customers
  await prisma.$executeRawUnsafe(
    `SELECT setval('"Customer_id_seq"', COALESCE((SELECT MAX(id) FROM "Customer"), 1), true)`,
  );
}
