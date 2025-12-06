import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../common/infra/persistence/prisma.service';
import {
  CustomerRepository,
  CustomerWithAccounts,
  CustomerWithAccountsAndLocks,
} from '../../application/repositories/customer.repository';

@Injectable()
export class PrismaCustomerRepository implements CustomerRepository {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<CustomerWithAccounts[]> {
    const customers = await this.prisma.customer.findMany({
      include: {
        accounts: true,
      },
      orderBy: { id: 'asc' },
    });

    return customers.map((customer) => ({
      id: customer.id,
      name: customer.name,
      accounts: customer.accounts.map((account) => ({
        id: account.id,
        customerId: account.customerId,
        balance: account.balance,
        accountNumber: account.accountNumber,
      })),
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    }));
  }

  async findById(id: number): Promise<CustomerWithAccounts | null> {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        accounts: true,
      },
    });

    if (!customer) return null;

    return {
      id: customer.id,
      name: customer.name,
      accounts: customer.accounts.map((account) => ({
        id: account.id,
        customerId: account.customerId,
        balance: account.balance,
        accountNumber: account.accountNumber,
      })),
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    };
  }

  async findByIdWithLocks(
    id: number,
  ): Promise<CustomerWithAccountsAndLocks | null> {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        accounts: {
          include: {
            locks: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    if (!customer) return null;

    return {
      id: customer.id,
      name: customer.name,
      accounts: customer.accounts.map((account) => ({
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
      })),
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    };
  }

  async exists(id: number): Promise<boolean> {
    const count = await this.prisma.customer.count({
      where: { id },
    });
    return count > 0;
  }

  async findAccountIdsByCustomerId(customerId: number): Promise<number[]> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        accounts: {
          select: { id: true },
        },
      },
    });

    return customer?.accounts.map((a) => a.id) || [];
  }

  async countActiveLocksByAccountIds(accountIds: number[]): Promise<number> {
    if (accountIds.length === 0) {
      return 0;
    }

    return this.prisma.accountLock.count({
      where: {
        accountId: { in: accountIds },
        isActive: true,
      },
    });
  }
}
