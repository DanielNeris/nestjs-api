import {
  setupTestApp,
  teardownTestApp,
  getRequest,
  prisma,
  seedPredefinedCustomers,
} from './setup-e2e';
import type { ApiResponse, CustomerData } from './types';

describe('customers HTTP controllers (E2E)', () => {
  beforeAll(async () => {
    await setupTestApp();
    await seedPredefinedCustomers();
  });

  afterAll(async () => {
    await teardownTestApp();
  });

  it('lists customers', async () => {
    const response = await getRequest().get('/customers').expect(200);

    const body = response.body as ApiResponse<CustomerData[]>;
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(4);
  });

  it('returns 404 for unknown customer on GET /customers/:id', async () => {
    await getRequest().get('/customers/99999').expect(404);
  });

  it('returns 400 when adding comment with invalid body', async () => {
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

  it('returns 404 when adding comment to unknown customer', async () => {
    await getRequest()
      .post('/customers/99999/comments')
      .send({
        message: 'x',
      })
      .expect(404);
  });

  it('returns 404 when locking unknown customer', async () => {
    await getRequest()
      .post('/customers/99999/locks')
      .send({
        reason: 'fraud',
      })
      .expect(404);
  });

  it('returns 404 when unlocking unknown customer', async () => {
    await getRequest().delete('/customers/99999/locks').expect(404);
  });
});
