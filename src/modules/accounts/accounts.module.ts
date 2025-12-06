import { Module } from '@nestjs/common';
import { AccountsController } from './infra/http/accounts.controller';
import { AccountsService } from './application/accounts.service';

@Module({
  controllers: [AccountsController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
