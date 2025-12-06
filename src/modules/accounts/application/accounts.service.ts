import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  CreateAccountDTO,
  AddCommentDTO,
  AddLockDTO,
} from '../infra/http/accounts.dto';
import { Prisma } from '../../../generated/prisma/client';
import { AccountRepository } from './repositories/account.repository';
import { TransactionRepository } from '../../transfers/application/repositories/transaction.repository';
import { CustomerRepository } from '../../customers/application/repositories/customer.repository';
const { Decimal } = Prisma;

@Injectable()
export class AccountsService {
  constructor(
    private accountRepository: AccountRepository,
    private transactionRepository: TransactionRepository,
    private customerRepository: CustomerRepository,
  ) {}

  async createAccount(dto: CreateAccountDTO) {
    const { customerId, initialDeposit } = dto;

    const customerExists = await this.customerRepository.exists(customerId);
    if (!customerExists) {
      throw new NotFoundException(`Customer with ID ${customerId} not found`);
    }

    const accountNumber = await this.generateAccountNumber();

    const account = await this.accountRepository.create({
      customerId,
      accountNumber,
      balance: new Decimal(initialDeposit),
    });

    if (initialDeposit > 0) {
      await this.transactionRepository.create({
        toAccountId: account.id,
        amount: new Decimal(initialDeposit),
        type: 'deposit',
        status: 'completed',
        description: 'Initial deposit',
      });
    }

    return {
      success: true,
      data: {
        ...account,
        balance: account.balance.toString(),
      },
    };
  }

  async getAccountBalance(accountId: number) {
    const account = await this.accountRepository.findById(accountId);

    if (!account) {
      throw new NotFoundException(`Account with ID ${accountId} not found`);
    }

    return {
      success: true,
      data: {
        accountId: account.id,
        accountNumber: account.accountNumber,
        balance: account.balance.toString(),
        customer: {
          id: account.customer.id,
          name: account.customer.name,
        },
      },
    };
  }

  async getTransferHistory(accountId: number) {
    const accountExists = await this.accountRepository.exists(accountId);
    if (!accountExists) {
      throw new NotFoundException(`Account with ID ${accountId} not found`);
    }

    const transactions =
      await this.transactionRepository.findByAccountId(accountId);

    return {
      success: true,
      data: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount.toString(),
        status: t.status,
        fromAccount: t.fromAccount
          ? {
              id: t.fromAccount.id,
              accountNumber: t.fromAccount.accountNumber,
              customer: t.fromAccount.customer.name,
            }
          : null,
        toAccount: t.toAccount
          ? {
              id: t.toAccount.id,
              accountNumber: t.toAccount.accountNumber,
              customer: t.toAccount.customer.name,
            }
          : null,
        description: t.description,
        createdAt: t.createdAt,
      })),
    };
  }

  async addComment(accountId: number, dto: AddCommentDTO) {
    const accountExists = await this.accountRepository.exists(accountId);
    if (!accountExists) {
      throw new NotFoundException(`Account with ID ${accountId} not found`);
    }

    const comment = await this.accountRepository.createComment(
      accountId,
      dto.comment,
    );

    return {
      success: true,
      data: comment,
    };
  }

  async getComments(accountId: number) {
    const accountExists = await this.accountRepository.exists(accountId);
    if (!accountExists) {
      throw new NotFoundException(`Account with ID ${accountId} not found`);
    }

    const comments = await this.accountRepository.findComments(accountId);

    return {
      success: true,
      data: comments,
    };
  }

  async addLock(accountId: number, dto: AddLockDTO) {
    const account = await this.accountRepository.findByIdWithLocks(accountId);

    if (!account) {
      throw new NotFoundException(`Account with ID ${accountId} not found`);
    }

    if (account.locks.length > 0) {
      throw new ConflictException('Account is already locked');
    }

    const lock = await this.accountRepository.createLock(accountId, dto.reason);

    return {
      success: true,
      data: lock,
    };
  }

  async removeLock(accountId: number) {
    const account = await this.accountRepository.findByIdWithLocks(accountId);

    if (!account) {
      throw new NotFoundException(`Account with ID ${accountId} not found`);
    }

    if (account.locks.length === 0) {
      throw new BadRequestException('Account is not locked');
    }

    await this.accountRepository.removeActiveLocks(accountId);

    return {
      success: true,
      message: 'Lock removed successfully',
    };
  }

  async isAccountLocked(accountId: number): Promise<boolean> {
    const activeLocks = await this.accountRepository.findActiveLocks(accountId);
    return activeLocks > 0;
  }

  private async generateAccountNumber(): Promise<string> {
    let accountNumber = '';
    let exists = true;

    while (exists) {
      accountNumber = Math.floor(
        1000000000 + Math.random() * 9000000000,
      ).toString();
      const account =
        await this.accountRepository.findByAccountNumber(accountNumber);
      exists = !!account;
    }

    return accountNumber;
  }
}
