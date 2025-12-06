import { Controller, Post, Body, Headers } from '@nestjs/common';
import { TransfersService } from '../../application/transfers.service';
import { CreateTransferDTO } from './transfers.dto';

@Controller()
export class TransfersController {
  constructor(private transfersService: TransfersService) {}

  @Post('transfers')
  createTransfer(
    @Body() dto: CreateTransferDTO,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.transfersService.createTransfer(dto, idempotencyKey);
  }
}
