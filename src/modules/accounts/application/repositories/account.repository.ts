import { Prisma } from '../../../../generated/prisma/client';

export interface AccountWithCustomer {
  id: number;
  customerId: number;
  balance: Prisma.Decimal;
  accountNumber: string;
  customer: {
    id: number;
    name: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface AccountWithLocks {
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
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateAccountData {
  customerId: number;
  accountNumber: string;
  balance: Prisma.Decimal;
}

export interface AccountCommentData {
  id: number;
  accountId: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AccountLockData {
  id: number;
  accountId: number;
  reason: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export abstract class AccountRepository {
  abstract findById(id: number): Promise<AccountWithCustomer | null>;
  abstract findByIdWithLocks(id: number): Promise<AccountWithLocks | null>;
  abstract findByAccountNumber(
    accountNumber: string,
  ): Promise<{ id: number } | null>;
  abstract create(data: CreateAccountData): Promise<AccountWithCustomer>;
  abstract findComments(accountId: number): Promise<AccountCommentData[]>;
  abstract createComment(
    accountId: number,
    comment: string,
  ): Promise<AccountCommentData>;
  abstract findActiveLocks(accountId: number): Promise<number>;
  abstract createLock(
    accountId: number,
    reason: string,
  ): Promise<AccountLockData>;
  abstract removeActiveLocks(accountId: number): Promise<void>;
  abstract exists(id: number): Promise<boolean>;
}
