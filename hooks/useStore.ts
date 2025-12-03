import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Customer, Transaction, AccountSummary, User, Supplier, SupplierTransaction, SupplierSummary } from '../types';

export type AppTheme = 'SKY' | 'INDIGO' | 'EMERALD' | 'VIOLET' | 'ROSE' | 'AMBER';

const THEMES: Record<AppTheme, Record<number, string>> = {
  SKY: {
    50: '240 249 255',
    100: '224 242 254',
    500: '14 165 233',
    600: '2 132 199',
    700: '3 105 161',
    800: '7 89 133',
    900: '12 74 110',
  },
  INDIGO: {
    50: '238 242 255',
    100: '224 231 255',
    500: '99 102 241',
    600: '79 70 229',
    700: '67 56 202',
    800: '55 48 163',
    900: '49 46 129',
  },
  EMERALD: {
    50: '236 253 245',
    100: '209 250 229',
    500: '16 185 129',
    600: '5 150 105',
    700: '4 120 87',
    800: '6 95 70',
    900: '6 78 59',
  },
  VIOLET: {
    50: '245 243 255',
    100: '237 233 254',
    500: '139 92 246',
    600: '124 58 237',
    700: '109 40 217',
    800: '91 33 182',
    900: '76 29 149',
  },
  ROSE: {
    50: '255 241 242',
    100: '255 228 230',
    500: '244 63 94',
    600: '225 29 72',
    700: '190 18 60',
    800: '159 18 57',
    900: '136 19 55',
  },
  AMBER: {
    50: '255 251 235',
    100: '254 243 199',
    500: '245 158 11',
    600: '217 119 6',
    700: '180 83 9',
    800: '146 64 14',
    900: '120 53 15',
  }
};

// Mock Data Initialization
const INITIAL_CUSTOMERS: Customer[] = [
  { id: '1', name: 'Logistics Pro Ltd', email: 'accounts@logispro.com', phone: '555-0101', creditLimit: 50000, creditTerm: 14, status: 'ACTIVE', createdAt: '2023-01-15' },
  { id: '2', name: 'City Transport Co', email: 'fin@citytrans.co', phone: '555-0102', creditLimit: 20000, creditTerm: 7, status: 'ON_HOLD', createdAt: '2023-03-10' },
  { id: '3', name: 'AgriCorp Farms', email: 'billing@agricorp.net', phone: '555-0103', creditLimit: 100000, creditTerm: 14, status: 'ACTIVE', createdAt: '2023-02-20' },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 't1', customerId: '1', date: '2023-10-01', type: 'INVOICE', status: 'COMPLETED', product: 'DIESEL', quantity: 1000, quantityOrdered: 1000, pricePerLitre: 1.50, totalValue: 1500, details: 'Bulk Diesel Delivery', runningBalanceSnapshot: 1500, deliveryNote: 'DN-100', invoiceNumber: 'INV-100' },
  { id: 't2', customerId: '1', date: '2023-10-05', type: 'INVOICE', status: 'COMPLETED', product: 'PETROL', quantity: 500, quantityOrdered: 500, pricePerLitre: 1.40, totalValue: 700, details: 'Fleet Petrol', runningBalanceSnapshot: 2200, deliveryNote: 'DN-102', invoiceNumber: 'INV-102' },
  { id: 't3', customerId: '1', date: '2023-10-10', type: 'PAYMENT', status: 'COMPLETED', totalValue: 2200, details: 'Payment Received - REF#999', runningBalanceSnapshot: 0 },
  { id: 't4', customerId: '2', date: '2023-10-01', type: 'INVOICE', status: 'COMPLETED', product: 'DIESEL', quantity: 2000, quantityOrdered: 2000, pricePerLitre: 1.50, totalValue: 3000, details: 'Bulk Diesel', runningBalanceSnapshot: 3000, deliveryNote: 'DN-105', invoiceNumber: 'INV-105' },
];

const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 's1', name: 'Global Energy Corp', email: 'sales@globalenergy.com', phone: '555-9988', contactPerson: 'Mike Ross', status: 'ACTIVE', createdAt: '2023-01-01' }
];

const INITIAL_SUPPLIER_TX: SupplierTransaction[] = [];

const INITIAL_USERS: User[] = [
  { id: 'u1', name: 'Jane Smith', email: 'admin@flawless.app', password: 'password123', role: 'ADMIN' }
];

// Helper to recalculate running balances for a specific customer
const recalculateCustomerBalances = (customerId: string, allTransactions: Transaction[]): Transaction[] => {
  const customerTx = allTransactions.filter(t => t.customerId === customerId);
  const otherTx = allTransactions.filter(t => t.customerId !== customerId);

  const sorted = customerTx.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let currentBalance = 0;
  const updatedCustomerTx = sorted.map(tx => {
    if (tx.status === 'COMPLETED') {
       const change = tx.type === 'INVOICE' ? tx.totalValue : -tx.totalValue;
       currentBalance += change;
    }
    return { ...tx, runningBalanceSnapshot: currentBalance };
  });

  return [...otherTx, ...updatedCustomerTx];
};

// Helper to recalculate running balances for a specific supplier
const recalculateSupplierBalances = (supplierId: string, allTransactions: SupplierTransaction[]): SupplierTransaction[] => {
  const supplierTx = allTransactions.filter(t => t.supplierId === supplierId);
  const otherTx = allTransactions.filter(t => t.supplierId !== supplierId);

  const sorted = supplierTx.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let currentBalance = 0;
  const updatedSupplierTx = sorted.map(tx => {
    if (tx.status === 'COMPLETED') {
       // For Suppliers: BILL increases debt (we owe more), PAYMENT decreases debt
       const change = tx.type === 'BILL' ? tx.totalValue : -tx.totalValue;
       currentBalance += change;
    }
    return { ...tx, runningBalanceSnapshot: currentBalance };
  });

  return [...otherTx, ...updatedSupplierTx];
};

interface StoreContextType {
  currentUser: User | null;
  users: User[];
  customers: Customer[];
  transactions: Transaction[];
  suppliers: Supplier[];
  supplierTransactions: SupplierTransaction[];
  theme: AppTheme;
  isDarkMode: boolean;
  login: (email: string, pass: string) => boolean;
  signup: (name: string, email: string, pass: string) => boolean;
  logout: () => void;
  updateUserProfile: (data: Partial<User>) => void;
  
  // Customer Actions
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => string;
  updateCustomer: (id: string, data: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  addTransaction: (tx: Omit<Transaction, 'id' | 'runningBalanceSnapshot'>) => void;
  updateTransaction: (id: string, data: Partial<Transaction>) => void;
  getCustomerSummary: (customerId: string) => AccountSummary;

  // Supplier Actions
  addSupplier: (supplier: Omit<Supplier, 'id' | 'createdAt'>) => string;
  deleteSupplier: (id: string) => void;
  addSupplierTransaction: (tx: Omit<SupplierTransaction, 'id' | 'runningBalanceSnapshot'>) => void;
  getSupplierSummary: (supplierId: string) => SupplierSummary;

  // Theme
  setTheme: (theme: AppTheme) => void;
  toggleDarkMode: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // --- AUTH STATE ---
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('flawless_session');
    return saved ? JSON.parse(saved) : null;
  });

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('flawless_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  // --- APP STATE ---
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('fuel_customers');
    return saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('fuel_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  // --- SUPPLIER STATE ---
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const saved = localStorage.getItem('fuel_suppliers');
    return saved ? JSON.parse(saved) : INITIAL_SUPPLIERS;
  });

  const [supplierTransactions, setSupplierTransactions] = useState<SupplierTransaction[]>(() => {
    const saved = localStorage.getItem('fuel_supplier_transactions');
    return saved ? JSON.parse(saved) : INITIAL_SUPPLIER_TX;
  });

  // --- THEME STATE ---
  const [theme, setTheme] = useState<AppTheme>(() => {
    return (localStorage.getItem('flawless_theme') as AppTheme) || 'SKY';
  });
  
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('flawless_dark_mode') === 'true';
  });

  // --- PERSISTENCE & SIDE EFFECTS ---
  useEffect(() => {
    localStorage.setItem('fuel_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('fuel_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('fuel_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('fuel_supplier_transactions', JSON.stringify(supplierTransactions));
  }, [supplierTransactions]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('flawless_session', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('flawless_session');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('flawless_users', JSON.stringify(users));
  }, [users]);

  // Apply Theme Colors
  useEffect(() => {
    localStorage.setItem('flawless_theme', theme);
    const colors = THEMES[theme];
    const root = document.documentElement;
    Object.entries(colors).forEach(([key, value]) => {
        root.style.setProperty(`--color-primary-${key}`, value as string);
    });
  }, [theme]);

  // Apply Dark Mode
  useEffect(() => {
    localStorage.setItem('flawless_dark_mode', String(isDarkMode));
    const root = document.documentElement;
    if (isDarkMode) {
        root.classList.add('dark');
    } else {
        root.classList.remove('dark');
    }
  }, [isDarkMode]);


  // --- AUTH ACTIONS ---
  const login = (email: string, pass: string): boolean => {
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pass);
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const signup = (name: string, email: string, pass: string): boolean => {
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return false; // User exists
    }
    const newUser: User = {
      id: crypto.randomUUID() as string,
      name,
      email,
      password: pass,
      role: 'ADMIN'
    };
    setUsers(prev => [...prev, newUser]);
    return true;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const updateUserProfile = (data: Partial<User>) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, ...data };
    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
  };


  // --- APP ACTIONS ---
  const addCustomer = (customer: Omit<Customer, 'id' | 'createdAt'>) => {
    const id = crypto.randomUUID() as string;
    const newCustomer: Customer = {
      ...customer,
      id,
      createdAt: new Date().toISOString(),
    };
    setCustomers(prev => [...prev, newCustomer]);
    return id;
  };

  const updateCustomer = (id: string, data: Partial<Customer>) => {
    setCustomers(prev => prev.map(c => c.id === id ? { ...c, ...data } : c));
  };

  const deleteCustomer = (id: string) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
    setTransactions(prev => prev.filter(t => t.customerId !== id));
  };

  const addTransaction = (tx: Omit<Transaction, 'id' | 'runningBalanceSnapshot'>) => {
    const newTx: Transaction = {
      ...tx,
      id: crypto.randomUUID() as string,
      runningBalanceSnapshot: 0, 
    };

    setTransactions(prev => {
      const all = [...prev, newTx];
      return recalculateCustomerBalances(tx.customerId, all);
    });
  };

  const updateTransaction = (id: string, data: Partial<Transaction>) => {
    setTransactions(prev => {
      const target = prev.find(t => t.id === id);
      if (!target) return prev;
      
      const updatedTx = { ...target, ...data };
      const all = prev.map(t => t.id === id ? updatedTx : t);
      return recalculateCustomerBalances(target.customerId, all);
    });
  };

  const getCustomerSummary = (customerId: string): AccountSummary => {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return { balance: 0, isOverLimit: false, isOverdue: false, overdueAmount: 0, availableCredit: 0 };

    const customerTx = transactions.filter(t => t.customerId === customerId);
    const sortedTx = [...customerTx].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const balance = sortedTx.reduce((acc, t) => {
      if (t.status !== 'COMPLETED') return acc;
      return t.type === 'INVOICE' ? acc + t.totalValue : acc - t.totalValue;
    }, 0);

    const isOverLimit = balance > customer.creditLimit;

    // FIFO Overdue Calculation
    const totalPayments = sortedTx.filter(t => t.type === 'PAYMENT' && t.status === 'COMPLETED').reduce((sum, t) => sum + t.totalValue, 0);
    
    let paymentsRemaining = totalPayments;
    let overdueAmount = 0;
    const now = new Date();

    sortedTx.filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED').forEach(inv => {
      const invDate = new Date(inv.date);
      const dueDate = new Date(invDate);
      dueDate.setDate(invDate.getDate() + customer.creditTerm);

      let invAmount = inv.totalValue;

      if (paymentsRemaining >= invAmount) {
        paymentsRemaining -= invAmount;
        invAmount = 0; 
      } else {
        invAmount -= paymentsRemaining;
        paymentsRemaining = 0; 
      }

      if (invAmount > 0 && now > dueDate) {
        overdueAmount += invAmount;
      }
    });

    return {
      balance,
      isOverLimit,
      isOverdue: overdueAmount > 0,
      overdueAmount,
      availableCredit: customer.creditLimit - balance
    };
  };

  // --- SUPPLIER ACTIONS ---
  const addSupplier = (supplier: Omit<Supplier, 'id' | 'createdAt'>) => {
    const id = crypto.randomUUID() as string;
    const newSupplier: Supplier = {
      ...supplier,
      id,
      createdAt: new Date().toISOString(),
    };
    setSuppliers(prev => [...prev, newSupplier]);
    return id;
  };

  const deleteSupplier = (id: string) => {
    setSuppliers(prev => prev.filter(s => s.id !== id));
    setSupplierTransactions(prev => prev.filter(t => t.supplierId !== id));
  };

  const addSupplierTransaction = (tx: Omit<SupplierTransaction, 'id' | 'runningBalanceSnapshot'>) => {
    const newTx: SupplierTransaction = {
      ...tx,
      id: crypto.randomUUID() as string,
      runningBalanceSnapshot: 0
    };

    setSupplierTransactions(prev => {
      const all = [...prev, newTx];
      return recalculateSupplierBalances(tx.supplierId, all);
    });
  };

  const getSupplierSummary = (supplierId: string): SupplierSummary => {
    const supplierTx = supplierTransactions.filter(t => t.supplierId === supplierId);
    
    // Balance calculation: Bill = debt increase (+), Payment = debt decrease (-)
    const balance = supplierTx.reduce((acc, t) => {
      return t.type === 'BILL' ? acc + t.totalValue : acc - t.totalValue;
    }, 0);

    const totalDiesel = supplierTx
      .filter(t => t.type === 'BILL' && t.product === 'DIESEL')
      .reduce((sum, t) => sum + (t.quantity || 0), 0);
      
    const totalPetrol = supplierTx
      .filter(t => t.type === 'BILL' && t.product === 'PETROL')
      .reduce((sum, t) => sum + (t.quantity || 0), 0);

    return { balance, totalDiesel, totalPetrol };
  };

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  const value = {
    currentUser,
    users,
    customers,
    transactions,
    suppliers,
    supplierTransactions,
    theme,
    isDarkMode,
    login,
    signup,
    logout,
    updateUserProfile,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addTransaction,
    updateTransaction,
    getCustomerSummary,
    addSupplier,
    deleteSupplier,
    addSupplierTransaction,
    getSupplierSummary,
    setTheme,
    toggleDarkMode
  };

  return React.createElement(StoreContext.Provider, { value }, children);
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};