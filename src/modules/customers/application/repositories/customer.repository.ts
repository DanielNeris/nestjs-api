import { Prisma } from '../../../../generated/prisma/client';

export interface CustomerWithAccounts {
  id: number;
  name: string;
  accounts: Array<{
    id: number;
    customerId: number;
    balance: Prisma.Decimal;
    accountNumber: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerWithAccountsAndLocks {
  id: number;
  name: string;
  accounts: Array<{
    id: number;
    customerId: number;
    balance: Prisma.Decimal;
    accountNumber: string;
    locks: Array<{
      id: number;
      accountId: number;
      reason: string;
      isActive: boolean;
    }>;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export abstract class CustomerRepository {
  abstract findAll(): Promise<CustomerWithAccounts[]>;
  abstract findById(id: number): Promise<CustomerWithAccounts | null>;
  abstract findByIdWithLocks(
    id: number,
  ): Promise<CustomerWithAccountsAndLocks | null>;
  abstract exists(id: number): Promise<boolean>;
  abstract findAccountIdsByCustomerId(customerId: number): Promise<number[]>;
  abstract countActiveLocksByAccountIds(accountIds: number[]): Promise<number>;
}
