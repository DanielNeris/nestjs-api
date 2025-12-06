import { Module } from '@nestjs/common';
import { CustomersController } from './infra/http/customers.controller';
import { CustomersService } from './application/customers.service';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [AccountsModule],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}
