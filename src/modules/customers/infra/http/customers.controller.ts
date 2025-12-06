import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  ParseIntPipe,
} from '@nestjs/common';
import { CustomersService } from '../../application/customers.service';
import { AddCommentDTO, AddLockDTO } from './customers.dto';

@Controller('customers')
export class CustomersController {
  constructor(private customersService: CustomersService) {}

  @Get()
  getAllCustomers() {
    return this.customersService.getAllCustomers();
  }

  @Get(':id')
  getCustomer(@Param('id', ParseIntPipe) id: number) {
    return this.customersService.getCustomer(id);
  }

  @Post(':id/comments')
  addComment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddCommentDTO,
  ) {
    return this.customersService.addComment(id, dto);
  }

  @Post(':id/locks')
  addLock(@Param('id', ParseIntPipe) id: number, @Body() dto: AddLockDTO) {
    return this.customersService.addLock(id, dto);
  }

  @Delete(':id/locks')
  removeLock(@Param('id', ParseIntPipe) id: number) {
    return this.customersService.removeLock(id);
  }
}
