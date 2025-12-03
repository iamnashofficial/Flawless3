export type CreditTerm = 7 | 14;

export type CustomerStatus = 'ACTIVE' | 'ON_HOLD' | 'BLOCKED';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  creditLimit: number;
  creditTerm: CreditTerm;
  status: CustomerStatus;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  email: string;
  phone: string;
  contactPerson: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export type ProductType = 'DIESEL' | 'PETROL';

export type TransactionStatus = 'PENDING' | 'COMPLETED';

export interface Transaction {
  id: string;
  customerId: string;
  date: string;
  type: 'INVOICE' | 'PAYMENT';
  status: TransactionStatus;
  
  // Invoice specific
  product?: ProductType;
  deliveryNote?: string;
  invoiceNumber?: string;
  quantityOrdered?: number;
  quantity?: number; // Quantity Delivered
  pricePerLitre?: number;
  
  // Payment specific
  paymentMethod?: string;
  reference?: string;

  // Common
  details: string;
  totalValue: number; // For invoice: qty * price. For payment: amount.
  runningBalanceSnapshot: number; // Balance AFTER this transaction
}

export interface SupplierTransaction {
  id: string;
  supplierId: string;
  date: string;
  type: 'BILL' | 'PAYMENT'; // BILL = We bought fuel, PAYMENT = We paid supplier
  status: 'COMPLETED';
  
  // Bill specific
  product?: ProductType;
  quantity?: number;
  pricePerLitre?: number;
  invoiceNumber?: string; // Supplier Invoice #
  
  // Payment specific
  reference?: string;

  // Common
  details: string;
  totalValue: number;
  runningBalanceSnapshot: number;
}

export interface AccountSummary {
  balance: number;
  isOverLimit: boolean;
  isOverdue: boolean;
  overdueAmount: number;
  availableCredit: number;
}

export interface SupplierSummary {
  balance: number; // Amount we owe
  totalDiesel: number;
  totalPetrol: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string; // Stored securely in a real app, plain for this demo
  role: 'ADMIN' | 'USER';
}