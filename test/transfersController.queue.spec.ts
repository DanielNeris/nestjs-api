import { setupTestApp, teardownTestApp, getRequest, prisma } from './setup-e2e';
import type { ApiResponse, AccountData, TransferData } from './types';

describe('transfers HTTP controller (queue branch) (E2E)', () => {
  let customer1Id: number;
  let customer2Id: number;

  beforeAll(async () => {
    await setupTestApp();

    const customer1 = await prisma.customer.create({
      data: { name: 'Test Customer 1' },
    });
    const customer2 = await prisma.customer.create({
      data: { name: 'Test Customer 2' },
    });
    customer1Id = customer1.id;
    customer2Id = customer2.id;
  });

  afterAll(async () => {
    await teardownTestApp();
  });

  it('returns 201 when transfer is queued', async () => {
    const account1Response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer1Id,
        initialDeposit: 100,
      })
      .expect(201);

    const account2Response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer2Id,
        initialDeposit: 50,
      })
      .expect(201);

    const account1Body = account1Response.body as ApiResponse<AccountData>;
    const account2Body = account2Response.body as ApiResponse<AccountData>;
    const account1Id = account1Body.data.id;
    const account2Id = account2Body.data.id;

    const idempotencyKey = `queue-case-${Date.now()}`;

    const response = await getRequest()
      .post('/transfers')
      .set('idempotency-key', idempotencyKey)
      .send({
        fromAccountId: account1Id,
        toAccountId: account2Id,
        amount: 10,
        description: 'Test description',
      })
      .expect(201);

    const body = response.body as ApiResponse<TransferData>;
    expect(body.success).toBe(true);
    expect(['queued', 'completed']).toContain(body.data.status);
    if (body.data.status === 'queued') {
      expect(body.data.jobId).toBeDefined();
      expect(body.data.message).toContain('queued');
    } else {
      expect(body.data.transactionId).toBeDefined();
      expect(body.data.message).toContain('completed');
    }
    expect(body.data.idempotencyKey).toBe(idempotencyKey);
  });
});
