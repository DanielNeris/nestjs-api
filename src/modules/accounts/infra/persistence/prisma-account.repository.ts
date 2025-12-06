import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../common/infra/persistence/prisma.service';
import {
  AccountRepository,
  AccountWithCustomer,
  AccountWithLocks,
  CreateAccountData,
  AccountCommentData,
  AccountLockData,
} from '../../application/repositories/account.repository';

@Injectable()
export class PrismaAccountRepository implements AccountRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: number): Promise<AccountWithCustomer | null> {
    const account = await this.prisma.account.findUnique({
      where: { id },
      include: {
        customer: true,
      },
    });

    if (!account) return null;

    return {
      id: account.id,
      customerId: account.customerId,
      balance: account.balance,
      accountNumber: account.accountNumber,
      customer: {
        id: account.customer.id,
        name: account.customer.name,
      },
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
    };
  }

  async findByIdWithLocks(id: number): Promise<AccountWithLocks | null> {
    const account = await this.prisma.account.findUnique({
      where: { id },
      include: {
        locks: {
          where: { isActive: true },
        },
      },
    });

    if (!account) return null;

    return {
      id: account.id,
      customerId: account.customerId,
      balance: account.balance,
      accountNumber: account.accountNumber,
      locks: account.locks.map((lock) => ({
        id: lock.id,
        accountId: lock.accountId,
        reason: lock.reason,
        isActive: lock.isActive,
      })),
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
    };
  }

  async findByAccountNumber(
    accountNumber: string,
  ): Promise<{ id: number } | null> {
    const account = await this.prisma.account.findUnique({
      where: { accountNumber },
      select: { id: true },
    });

    return account;
  }

  async create(data: CreateAccountData): Promise<AccountWithCustomer> {
    const account = await this.prisma.account.create({
      data: {
        customerId: data.customerId,
        accountNumber: data.accountNumber,
        balance: data.balance,
      },
      include: {
        customer: true,
      },
    });

    return {
      id: account.id,
      customerId: account.customerId,
      balance: account.balance,
      accountNumber: account.accountNumber,
      customer: {
        id: account.customer.id,
        name: account.customer.name,
      },
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
    };
  }

  async findComments(accountId: number): Promise<AccountCommentData[]> {
    const comments = await this.prisma.accountComment.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
    });

    return comments.map((comment) => ({
      id: comment.id,
      accountId: comment.accountId,
      comment: comment.comment,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    }));
  }

  async createComment(
    accountId: number,
    comment: string,
  ): Promise<AccountCommentData> {
    const created = await this.prisma.accountComment.create({
      data: {
        accountId,
        comment,
      },
    });

    return {
      id: created.id,
      accountId: created.accountId,
      comment: created.comment,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    };
  }

  async findActiveLocks(accountId: number): Promise<number> {
    return this.prisma.accountLock.count({
      where: {
        accountId,
        isActive: true,
      },
    });
  }

  async createLock(
    accountId: number,
    reason: string,
  ): Promise<AccountLockData> {
    const lock = await this.prisma.accountLock.create({
      data: {
        accountId,
        reason,
        isActive: true,
      },
    });

    return {
      id: lock.id,
      accountId: lock.accountId,
      reason: lock.reason,
      isActive: lock.isActive,
      createdAt: lock.createdAt,
      updatedAt: lock.updatedAt,
    };
  }

  async removeActiveLocks(accountId: number): Promise<void> {
    await this.prisma.accountLock.updateMany({
      where: {
        accountId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });
  }

  async exists(id: number): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: { id },
    });
    return count > 0;
  }
}
