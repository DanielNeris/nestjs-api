import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  HttpException,
} from '@nestjs/common';
import { AccountsService } from '../../accounts/application/accounts.service';
import { AddCommentDTO, AddLockDTO } from '../infra/http/customers.dto';
import { CustomerRepository } from './repositories/customer.repository';

@Injectable()
export class CustomersService {
  constructor(
    private customerRepository: CustomerRepository,
    private accountsService: AccountsService,
  ) {}

  async getAllCustomers() {
    const customers = await this.customerRepository.findAll();

    return {
      success: true,
      data: customers,
    };
  }

  async getCustomer(id: number) {
    const customer = await this.customerRepository.findByIdWithLocks(id);

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    return {
      success: true,
      data: customer,
    };
  }

  async addComment(customerId: number, dto: AddCommentDTO) {
    const customer = await this.customerRepository.findById(customerId);

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${customerId} not found`);
    }

    const comments = await Promise.all(
      customer.accounts.map((account) =>
        this.accountsService.addComment(account.id, {
          comment: `[Customer ${customerId}] ${dto.message}`,
        }),
      ),
    );

    return {
      success: true,
      data: {
        customerId,
        message: dto.message,
        accountsAffected: customer.accounts.length,
        comments: comments.map((c) => c.data),
      },
    };
  }

  async addLock(customerId: number, dto: AddLockDTO) {
    const customer = await this.customerRepository.findById(customerId);

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${customerId} not found`);
    }

    if (customer.accounts.length === 0) {
      throw new BadRequestException(
        `Customer ${customerId} has no accounts to lock`,
      );
    }

    const locks = await Promise.all(
      customer.accounts.map((account) =>
        this.accountsService
          .addLock(account.id, {
            reason: `[Customer ${customerId}] ${dto.reason}`,
          })
          .catch((error: HttpException) => {
            if (error.getStatus() === 409) {
              return null;
            }
            throw error;
          }),
      ),
    );

    const successfulLocks = locks.filter((l) => l !== null);

    if (successfulLocks.length === 0) {
      throw new ConflictException(
        `All accounts for customer ${customerId} are already locked`,
      );
    }

    return {
      success: true,
      data: {
        customerId,
        reason: dto.reason,
        accountsLocked: successfulLocks.length,
        totalAccounts: customer.accounts.length,
        locks: successfulLocks.map((l) => l.data),
      },
    };
  }

  async removeLock(customerId: number) {
    const customer = await this.customerRepository.findById(customerId);

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${customerId} not found`);
    }

    const results = await Promise.all(
      customer.accounts.map((account) =>
        this.accountsService
          .removeLock(account.id)
          .catch((error: HttpException) => {
            if (error.getStatus() === 400) {
              return { success: false, accountId: account.id };
            }
            throw error;
          }),
      ),
    );

    const successfulUnlocks = results.filter((r) => r.success !== false);

    if (successfulUnlocks.length === 0) {
      throw new BadRequestException(
        `No accounts for customer ${customerId} are currently locked`,
      );
    }

    return {
      success: true,
      message: `Removed locks from ${successfulUnlocks.length} account(s)`,
      customerId,
      accountsUnlocked: successfulUnlocks.length,
      totalAccounts: customer.accounts.length,
    };
  }
}
