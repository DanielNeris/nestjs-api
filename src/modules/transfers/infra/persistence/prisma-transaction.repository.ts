import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../common/infra/persistence/prisma.service';
import {
  TransactionRepository,
  TransactionWithAccounts,
  CreateTransactionData,
  AccountForTransaction,
} from '../../application/repositories/transaction.repository';
import { Prisma } from '../../../../generated/prisma/client';
import { PrismaClient } from '../../../../generated/prisma/client';

type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'
>;

@Injectable()
export class PrismaTransactionRepository implements TransactionRepository {
  constructor(
    private prisma: PrismaService | PrismaClient | PrismaTransactionClient,
  ) {}

  async findByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<{ id: number } | null> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });

    return transaction;
  }

  async findByAccountId(accountId: number): Promise<TransactionWithAccounts[]> {
    const transactions = await this.prisma.transaction.findMany({
      where: {
        OR: [{ fromAccountId: accountId }, { toAccountId: accountId }],
      },
      include: {
        fromAccount: {
          include: { customer: true },
        },
        toAccount: {
          include: { customer: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return transactions.map((t) => ({
      id: t.id,
      fromAccountId: t.fromAccountId,
      toAccountId: t.toAccountId,
      amount: t.amount,
      type: t.type,
      status: t.status,
      idempotencyKey: t.idempotencyKey,
      description: t.description,
      fromAccount: t.fromAccount
        ? {
            id: t.fromAccount.id,
            accountNumber: t.fromAccount.accountNumber,
            customer: {
              name: t.fromAccount.customer.name,
            },
          }
        : null,
      toAccount: t.toAccount
        ? {
            id: t.toAccount.id,
            accountNumber: t.toAccount.accountNumber,
            customer: {
              name: t.toAccount.customer.name,
            },
          }
        : null,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    }));
  }

  async create(data: CreateTransactionData): Promise<{ id: number }> {
    const transaction = await this.prisma.transaction.create({
      data: {
        fromAccountId: data.fromAccountId,
        toAccountId: data.toAccountId,
        amount: data.amount,
        type: data.type,
        status: data.status,
        idempotencyKey: data.idempotencyKey || undefined,
        description: data.description || undefined,
      },
      select: { id: true },
    });

    return transaction;
  }

  async findAccountForUpdate(
    id: number,
  ): Promise<AccountForTransaction | null> {
    const account = await this.prisma.account.findUnique({
      where: { id },
      select: {
        id: true,
        balance: true,
      },
    });

    return account;
  }

  async updateAccountBalance(
    id: number,
    amount: Prisma.Decimal,
    operation: 'increment' | 'decrement',
  ): Promise<void> {
    await this.prisma.account.update({
      where: { id },
      data: {
        balance: {
          [operation]: amount,
        },
      },
    });
  }

  async executeTransaction<T>(
    callback: (tx: TransactionRepository) => Promise<T>,
  ): Promise<T> {
    if (this.prisma instanceof PrismaService) {
      return this.prisma.$transaction(async (prismaTx) => {
        const txRepository = new PrismaTransactionRepository(
          prismaTx as PrismaTransactionClient,
        );
        return callback(txRepository);
      });
    }
    // If it's already a transaction client, just use it
    const txRepository = new PrismaTransactionRepository(this.prisma);
    return callback(txRepository);
  }

  async findAccountWithCustomer(id: number): Promise<{
    id: number;
    customer: {
      accounts: Array<{ id: number }>;
    };
  } | null> {
    const account = await this.prisma.account.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            accounts: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!account) return null;

    return {
      id: account.id,
      customer: {
        accounts: account.customer.accounts,
      },
    };
  }
}
