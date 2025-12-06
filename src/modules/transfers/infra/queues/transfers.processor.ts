import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../../../../common/infra/persistence/prisma.service';
import { AccountsService } from '../../../accounts/application/accounts.service';
import { TransactionRepository } from '../../application/repositories/transaction.repository';
import { Prisma } from '../../../../generated/prisma/client';
const { Decimal } = Prisma;

export interface TransferJobData {
  fromAccountId: number;
  toAccountId: number;
  amount: number;
  idempotencyKey?: string;
  description?: string;
}

@Processor('transfers')
export class TransfersProcessor extends WorkerHost {
  constructor(
    private prisma: PrismaService,
    private accountsService: AccountsService,
    private transactionRepository: TransactionRepository,
  ) {
    super();
  }

  async process(job: Job<TransferJobData>) {
    const { fromAccountId, toAccountId, amount, idempotencyKey, description } =
      job.data;

    if (idempotencyKey) {
      const existingTransaction =
        await this.transactionRepository.findByIdempotencyKey(idempotencyKey);

      if (existingTransaction) {
        return {
          success: true,
          message: 'Transfer already processed',
          transactionId: existingTransaction.id,
        };
      }
    }

    const fromLocked =
      await this.accountsService.isAccountLocked(fromAccountId);
    const toLocked = await this.accountsService.isAccountLocked(toAccountId);

    if (fromLocked) {
      throw new Error(`Source account ${fromAccountId} is locked`);
    }

    if (toLocked) {
      throw new Error(`Destination account ${toAccountId} is locked`);
    }

    const result = await this.transactionRepository.executeTransaction(
      async (tx) => {
        const fromAccount = await tx.findAccountForUpdate(fromAccountId);
        const toAccount = await tx.findAccountForUpdate(toAccountId);

        if (!fromAccount) {
          throw new Error(`Source account ${fromAccountId} not found`);
        }

        if (!toAccount) {
          throw new Error(`Destination account ${toAccountId} not found`);
        }

        const amountDecimal = new Decimal(amount);

        if (fromAccount.balance.lessThan(amountDecimal)) {
          throw new Error('Insufficient balance');
        }

        await tx.updateAccountBalance(
          fromAccountId,
          amountDecimal,
          'decrement',
        );
        await tx.updateAccountBalance(toAccountId, amountDecimal, 'increment');

        const transaction = await tx.create({
          fromAccountId,
          toAccountId,
          amount: amountDecimal,
          type: 'transfer',
          status: 'completed',
          idempotencyKey: idempotencyKey || undefined,
          description,
        });

        return transaction;
      },
    );

    return {
      success: true,
      transactionId: result.id,
      message: 'Transfer completed successfully',
    };
  }
}
