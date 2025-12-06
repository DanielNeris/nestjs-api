import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  ParseIntPipe,
  Delete,
} from '@nestjs/common';
import { AccountsService } from '../../application/accounts.service';
import { CreateAccountDTO, AddCommentDTO, AddLockDTO } from './accounts.dto';

@Controller('accounts')
export class AccountsController {
  constructor(private accountsService: AccountsService) {}

  @Post()
  createAccount(@Body() dto: CreateAccountDTO) {
    return this.accountsService.createAccount(dto);
  }

  @Get(':id/balance')
  getBalance(@Param('id', ParseIntPipe) id: number) {
    return this.accountsService.getAccountBalance(id);
  }

  @Get(':id/transfers')
  getTransfers(@Param('id', ParseIntPipe) id: number) {
    return this.accountsService.getTransferHistory(id);
  }

  @Post(':id/comments')
  addComment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddCommentDTO,
  ) {
    return this.accountsService.addComment(id, dto);
  }

  @Get(':id/comments')
  getComments(@Param('id', ParseIntPipe) id: number) {
    return this.accountsService.getComments(id);
  }

  @Post(':id/locks')
  addLock(@Param('id', ParseIntPipe) id: number, @Body() dto: AddLockDTO) {
    return this.accountsService.addLock(id, dto);
  }

  @Delete(':id/locks')
  removeLock(@Param('id', ParseIntPipe) id: number) {
    return this.accountsService.removeLock(id);
  }
}
