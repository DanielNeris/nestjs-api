import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TransfersController } from './infra/http/transfers.controller';
import { TransfersService } from './application/transfers.service';
import { TransfersProcessor } from './infra/queues/transfers.processor';
import { AccountsModule } from '../accounts/accounts.module';
import { CustomersModule } from '../customers/customers.module';

@Module({
  imports: [
    ...(process.env.NODE_ENV === 'test'
      ? []
      : [
          BullModule.registerQueue({
            name: 'transfers',
          }),
        ]),
    AccountsModule,
    CustomersModule,
  ],
  controllers: [TransfersController],
  providers: [
    TransfersService,
    ...(process.env.NODE_ENV === 'test' ? [] : [TransfersProcessor]),
  ],
})
export class TransfersModule {}
