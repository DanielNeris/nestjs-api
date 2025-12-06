import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CreateTransferDTO } from '../infra/http/transfers.dto';
import { AccountsService } from '../../accounts/application/accounts.service';
import { Prisma } from '../../../generated/prisma/client';
import { TransactionRepository } from './repositories/transaction.repository';
import { AccountRepository } from '../../accounts/application/repositories/account.repository';
import { CustomerRepository } from '../../customers/application/repositories/customer.repository';
const { Decimal } = Prisma;

@Injectable()
export class TransfersService {
  constructor(
    @Optional() @InjectQueue('transfers') private transfersQueue: Queue | null,
    private transactionRepository: TransactionRepository,
    private accountRepository: AccountRepository,
    private customerRepository: CustomerRepository,
    private accountsService: AccountsService,
  ) {}

  async createTransfer(
    dto: CreateTransferDTO,
    idempotencyKeyFromHeader?: string,
  ) {
    const { fromAccountId, toAccountId, amount, idempotencyKey, description } =
      dto;

    const finalIdempotencyKey = idempotencyKey || idempotencyKeyFromHeader;

    if (!finalIdempotencyKey) {
      throw new BadRequestException(
        'idempotency-key is required (provide as header or in request body)',
      );
    }

    const fromAccount = await this.accountRepository.findById(fromAccountId);
    const toAccount = await this.accountRepository.findById(toAccountId);

    if (!fromAccount) {
      throw new NotFoundException(
        `Source account with ID ${fromAccountId} not found`,
      );
    }

    if (!toAccount) {
      throw new NotFoundException(
        `Destination account with ID ${toAccountId} not found`,
      );
    }

    if (fromAccountId === toAccountId) {
      throw new BadRequestException(
        'Source and destination accounts cannot be the same',
      );
    }

    const [
      fromLocked,
      toLocked,
      fromAccountWithCustomer,
      toAccountWithCustomer,
    ] = await Promise.all([
      this.accountsService.isAccountLocked(fromAccountId),
      this.accountsService.isAccountLocked(toAccountId),
      this.transactionRepository.findAccountWithCustomer(fromAccountId),
      this.transactionRepository.findAccountWithCustomer(toAccountId),
    ]);

    const fromAccountIds =
      fromAccountWithCustomer?.customer.accounts.map((a) => a.id) || [];
    const toAccountIds =
      toAccountWithCustomer?.customer.accounts.map((a) => a.id) || [];

    const [fromCustomerHasLockedAccounts, toCustomerHasLockedAccounts] =
      await Promise.all([
        this.customerRepository.countActiveLocksByAccountIds(fromAccountIds),
        this.customerRepository.countActiveLocksByAccountIds(toAccountIds),
      ]).then(([from, to]) => [from > 0, to > 0]);

    if (fromLocked || fromCustomerHasLockedAccounts) {
      throw new ConflictException(
        `Source account ${fromAccountId} or customer is locked`,
      );
    }

    if (toLocked || toCustomerHasLockedAccounts) {
      throw new ConflictException(
        `Destination account ${toAccountId} or customer is locked`,
      );
    }

    if (process.env.NODE_ENV === 'test') {
      if (finalIdempotencyKey) {
        const existingTransaction =
          await this.transactionRepository.findByIdempotencyKey(
            finalIdempotencyKey,
          );

        if (existingTransaction) {
          return {
            success: true,
            data: {
              transactionId: existingTransaction.id,
              idempotencyKey: finalIdempotencyKey,
              status: 'completed',
              message: 'Transfer already processed',
            },
          };
        }
      }

      const result = await this.transactionRepository.executeTransaction(
        async (tx) => {
          const fromAccount = await tx.findAccountForUpdate(fromAccountId);
          const toAccount = await tx.findAccountForUpdate(toAccountId);

          if (!fromAccount) {
            throw new NotFoundException(
              `Source account ${fromAccountId} not found`,
            );
          }

          if (!toAccount) {
            throw new NotFoundException(
              `Destination account ${toAccountId} not found`,
            );
          }

          const amountDecimal = new Decimal(amount);

          if (fromAccount.balance.lessThan(amountDecimal)) {
            throw new BadRequestException('Insufficient balance');
          }

          await tx.updateAccountBalance(
            fromAccountId,
            amountDecimal,
            'decrement',
          );
          await tx.updateAccountBalance(
            toAccountId,
            amountDecimal,
            'increment',
          );

          const transaction = await tx.create({
            fromAccountId,
            toAccountId,
            amount: amountDecimal,
            type: 'transfer',
            status: 'completed',
            idempotencyKey: finalIdempotencyKey,
            description,
          });

          return transaction;
        },
      );

      return {
        success: true,
        data: {
          transactionId: result.id,
          idempotencyKey: finalIdempotencyKey,
          status: 'completed',
          message: 'Transfer completed',
        },
      };
    }

    if (!this.transfersQueue) {
      throw new Error('Transfer queue is not configured');
    }

    const job = await this.transfersQueue.add(
      'process-transfer',
      {
        fromAccountId,
        toAccountId,
        amount,
        idempotencyKey: finalIdempotencyKey,
        description,
      },
      {
        jobId: finalIdempotencyKey,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    );
    return {
      success: true,
      data: {
        jobId: job.id,
        idempotencyKey: finalIdempotencyKey,
        status: 'queued',
        message: 'Transfer queued for processing',
      },
    };
  }
}
