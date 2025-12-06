import {
  setupTestApp,
  teardownTestApp,
  getRequest,
  prisma,
  seedPredefinedCustomers,
} from './setup-e2e';
import type { ApiResponse, CustomerData } from './types';

describe('customerService (E2E)', () => {
  beforeAll(async () => {
    await setupTestApp();
    await seedPredefinedCustomers();
  });

  afterAll(async () => {
    await teardownTestApp();
  });

  it('lists predefined customers', async () => {
    const response = await getRequest().get('/customers').expect(200);

    const body = response.body as ApiResponse<CustomerData[]>;
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(4);
  });

  it('gets a single customer', async () => {
    const customer = await prisma.customer.create({
      data: { name: 'Test Customer' },
    });

    const response = await getRequest()
      .get(`/customers/${customer.id}`)
      .expect(200);

    const body = response.body as ApiResponse<CustomerData>;
    expect(body.success).toBe(true);
    expect(body.data.name).toBeTruthy();
    expect(body.data.id).toBe(customer.id);
  });

  it('throws when getting a non-existent customer', async () => {
    await getRequest().get('/customers/99999').expect(404);
  });

  it('adds internal comments', async () => {
    const customer = await prisma.customer.create({
      data: { name: 'VIP Customer' },
    });

    await getRequest()
      .post('/accounts')
      .send({
        customerId: customer.id,
        initialDeposit: 0,
      })
      .expect(201);

    const response = await getRequest()
      .post(`/customers/${customer.id}/comments`)
      .send({
        message: 'VIP customer',
      })
      .expect(201);

    const body = response.body as ApiResponse<{ message: string }>;
    expect(body.success).toBe(true);
    expect(body.data.message).toBe('VIP customer');
  });

  it('prevents adding empty comment', async () => {
    const customer = await prisma.customer.create({
      data: { name: 'Test Customer' },
    });

    await getRequest()
      .post(`/customers/${customer.id}/comments`)
      .send({
        message: '',
      })
      .expect(400);
  });

  it('locks and unlocks a customer', async () => {
    const customer = await prisma.customer.create({
      data: { name: 'Test Customer' },
    });

    await getRequest()
      .post('/accounts')
      .send({
        customerId: customer.id,
        initialDeposit: 100,
      })
      .expect(201);

    const lockResponse = await getRequest()
      .post(`/customers/${customer.id}/locks`)
      .send({
        reason: 'suspicious activity',
      })
      .expect(201);

    const lockBody = lockResponse.body as ApiResponse<{
      accountsLocked: number;
    }>;
    expect(lockBody.success).toBe(true);
    expect(lockBody.data.accountsLocked).toBeGreaterThan(0);

    const unlockResponse = await getRequest()
      .delete(`/customers/${customer.id}/locks`)
      .expect(200);

    const unlockBody = unlockResponse.body as ApiResponse<unknown>;
    expect(unlockBody.success).toBe(true);
  });

  it('supports lock reason', async () => {
    const customer = await prisma.customer.create({
      data: { name: 'Test Customer' },
    });

    await getRequest()
      .post('/accounts')
      .send({
        customerId: customer.id,
        initialDeposit: 100,
      })
      .expect(201);

    const response = await getRequest()
      .post(`/customers/${customer.id}/locks`)
      .send({
        reason: 'fraud investigation',
      })
      .expect(201);

    const body = response.body as ApiResponse<{ reason: string }>;
    expect(body.success).toBe(true);
    expect(body.data.reason).toContain('fraud investigation');
  });
});
