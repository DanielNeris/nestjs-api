// Shared types for test files
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
}

export interface AccountData {
  id: number;
  customerId: number;
  balance: string;
  accountNumber: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BalanceData {
  balance: string;
}

export interface TransferData {
  transactionId?: number;
  jobId?: string;
  idempotencyKey: string;
  status: string;
  message?: string;
}

export interface TransferHistoryItem {
  id: number;
  fromAccountId: number | null;
  toAccountId: number | null;
  amount: string;
  type: string;
  status: string;
  idempotencyKey: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerData {
  id: number;
  name: string;
  accounts: Array<{
    id: number;
    customerId: number;
    balance: string;
    accountNumber: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface LockData {
  id: number;
  accountId: number;
  reason: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CommentData {
  id: number;
  accountId: number;
  comment: string;
  createdAt?: string;
  updatedAt?: string;
}
