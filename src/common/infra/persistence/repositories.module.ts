import { Module, Global } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { AccountRepository } from '../../../modules/accounts/application/repositories/account.repository';
import { PrismaAccountRepository } from '../../../modules/accounts/infra/persistence/prisma-account.repository';
import { CustomerRepository } from '../../../modules/customers/application/repositories/customer.repository';
import { PrismaCustomerRepository } from '../../../modules/customers/infra/persistence/prisma-customer.repository';
import { TransactionRepository } from '../../../modules/transfers/application/repositories/transaction.repository';
import { PrismaTransactionRepository } from '../../../modules/transfers/infra/persistence/prisma-transaction.repository';

@Global()
@Module({
  providers: [
    PrismaService,
    {
      provide: AccountRepository,
      useClass: PrismaAccountRepository,
    },
    {
      provide: CustomerRepository,
      useClass: PrismaCustomerRepository,
    },
    {
      provide: TransactionRepository,
      useFactory: (prisma: PrismaService) => {
        return new PrismaTransactionRepository(prisma);
      },
      inject: [PrismaService],
    },
  ],
  exports: [
    PrismaService,
    AccountRepository,
    CustomerRepository,
    TransactionRepository,
  ],
})
export class RepositoriesModule {}
