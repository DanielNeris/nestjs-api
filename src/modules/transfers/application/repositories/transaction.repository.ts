import { Prisma } from '../../../../generated/prisma/client';

export interface TransactionWithAccounts {
  id: number;
  fromAccountId: number | null;
  toAccountId: number | null;
  amount: Prisma.Decimal;
  type: string;
  status: string;
  idempotencyKey: string | null;
  description: string | null;
  fromAccount: {
    id: number;
    accountNumber: string;
    customer: {
      name: string;
    };
  } | null;
  toAccount: {
    id: number;
    accountNumber: string;
    customer: {
      name: string;
    };
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTransactionData {
  fromAccountId?: number | null;
  toAccountId?: number | null;
  amount: Prisma.Decimal;
  type: string;
  status: string;
  idempotencyKey?: string | null;
  description?: string | null;
}

export interface AccountForTransaction {
  id: number;
  balance: Prisma.Decimal;
}

export abstract class TransactionRepository {
  abstract findByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<{ id: number } | null>;
  abstract findByAccountId(
    accountId: number,
  ): Promise<TransactionWithAccounts[]>;
  abstract create(data: CreateTransactionData): Promise<{ id: number }>;
  abstract findAccountForUpdate(
    id: number,
  ): Promise<AccountForTransaction | null>;
  abstract updateAccountBalance(
    id: number,
    amount: Prisma.Decimal,
    operation: 'increment' | 'decrement',
  ): Promise<void>;
  abstract executeTransaction<T>(
    callback: (tx: TransactionRepository) => Promise<T>,
  ): Promise<T>;
  abstract findAccountWithCustomer(id: number): Promise<{
    id: number;
    customer: {
      accounts: Array<{ id: number }>;
    };
  } | null>;
}
