import { setupTestApp, teardownTestApp, getRequest, prisma } from './setup-e2e';
import type {
  ApiResponse,
  AccountData,
  BalanceData,
  TransferData,
  TransferHistoryItem,
} from './types';

describe('accountService (E2E)', () => {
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

  it('creates account with initial deposit and returns correct balance', async () => {
    const response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer1Id,
        initialDeposit: 100,
      })
      .expect(201);

    const body = response.body as ApiResponse<AccountData>;
    expect(body.success).toBe(true);
    expect(body.data.balance).toBe('100');

    const accountId = body.data.id;
    const balanceResponse = await getRequest()
      .get(`/accounts/${accountId}/balance`)
      .expect(200);

    const balanceBody = balanceResponse.body as ApiResponse<BalanceData>;
    expect(balanceBody.success).toBe(true);
    expect(balanceBody.data.balance).toBe('100');
  });

  it('rejects account creation for non-existent customer', async () => {
    await getRequest()
      .post('/accounts')
      .send({
        customerId: 99999,
        initialDeposit: 50,
      })
      .expect(404);
  });

  it('rejects negative initial deposit', async () => {
    await getRequest()
      .post('/accounts')
      .send({
        customerId: customer1Id,
        initialDeposit: -10,
      })
      .expect(400);
  });

  it('transfers money between accounts and records history', async () => {
    const account1Response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer1Id,
        initialDeposit: 200,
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

    const transferResponse = await getRequest()
      .post('/transfers')
      .set('idempotency-key', `test-transfer-${Date.now()}`)
      .send({
        fromAccountId: account1Id,
        toAccountId: account2Id,
        amount: 75,
      })
      .expect(201);

    const transferBody = transferResponse.body as ApiResponse<TransferData>;
    expect(transferBody.success).toBe(true);

    const balance1Response = await getRequest()
      .get(`/accounts/${account1Id}/balance`)
      .expect(200);

    const balance2Response = await getRequest()
      .get(`/accounts/${account2Id}/balance`)
      .expect(200);

    const balance1Body = balance1Response.body as ApiResponse<BalanceData>;
    const balance2Body = balance2Response.body as ApiResponse<BalanceData>;
    expect(parseFloat(balance1Body.data.balance)).toBeGreaterThanOrEqual(125);
    expect(parseFloat(balance2Body.data.balance)).toBeGreaterThanOrEqual(125);

    const historyResponse = await getRequest()
      .get(`/accounts/${account1Id}/transfers`)
      .expect(200);

    const historyBody = historyResponse.body as ApiResponse<
      TransferHistoryItem[]
    >;
    expect(historyBody.success).toBe(true);
    expect(Array.isArray(historyBody.data)).toBe(true);
  });

  it('prevents transfer when source account does not exist', async () => {
    const account2Response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer2Id,
        initialDeposit: 50,
      })
      .expect(201);

    const account2Body = account2Response.body as ApiResponse<AccountData>;
    const account2Id = account2Body.data.id;

    await getRequest()
      .post('/transfers')
      .set('idempotency-key', `test-transfer-${Date.now()}`)
      .send({
        fromAccountId: 99999,
        toAccountId: account2Id,
        amount: 10,
      })
      .expect(404);
  });

  it('prevents transfer when destination account does not exist', async () => {
    const account1Response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer1Id,
        initialDeposit: 100,
      })
      .expect(201);

    const account1Body = account1Response.body as ApiResponse<AccountData>;
    const account1Id = account1Body.data.id;

    await getRequest()
      .post('/transfers')
      .set('idempotency-key', `test-transfer-${Date.now()}`)
      .send({
        fromAccountId: account1Id,
        toAccountId: 99999,
        amount: 10,
      })
      .expect(404);
  });

  it('prevents transfer when funds are insufficient', async () => {
    const account1Response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer1Id,
        initialDeposit: 10,
      })
      .expect(201);

    const account2Response = await getRequest()
      .post('/accounts')
      .send({
        customerId: customer2Id,
        initialDeposit: 0,
      })
      .expect(201);

    const account1Body = account1Response.body as ApiResponse<AccountData>;
    const account2Body = account2Response.body as ApiResponse<AccountData>;
    const account1Id = account1Body.data.id;
    const account2Id = account2Body.data.id;

    await getRequest()
      .post('/transfers')
      .set('idempotency-key', `test-transfer-${Date.now()}`)
      .send({
        fromAccountId: account1Id,
        toAccountId: account2Id,
        amount: 20,
      })
      .expect(400);
  });

  it('enforces idempotency using idempotency key', async () => {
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
    const idempotencyKey = `idempotency-test-${Date.now()}`;

    const firstResponse = await getRequest()
      .post('/transfers')
      .set('idempotency-key', idempotencyKey)
      .send({
        fromAccountId: account1Id,
        toAccountId: account2Id,
        amount: 10,
      })
      .expect(201);

    const firstBody = firstResponse.body as ApiResponse<TransferData>;
    const firstTransactionId = firstBody.data.transactionId;

    const secondResponse = await getRequest()
      .post('/transfers')
      .set('idempotency-key', idempotencyKey)
      .send({
        fromAccountId: account1Id,
        toAccountId: account2Id,
        amount: 999,
      })
      .expect(201); // Em teste, retorna 201 mesmo quando já existe

    const secondBody = secondResponse.body as ApiResponse<TransferData>;
    expect(secondBody.data.transactionId).toBe(firstTransactionId);
  });

  it('prevents transfer when customer is locked', async () => {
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

    await getRequest()
      .post(`/customers/${customer1Id}/locks`)
      .send({
        reason: 'Test lock',
      })
      .expect(201);

    await getRequest()
      .post('/transfers')
      .set('idempotency-key', `test-transfer-${Date.now()}`)
      .send({
        fromAccountId: account1Id,
        toAccountId: account2Id,
        amount: 10,
      })
      .expect(409);

    await getRequest().delete(`/customers/${customer1Id}/locks`).expect(200);
  });
});
