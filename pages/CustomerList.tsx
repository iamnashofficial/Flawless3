import React, { useState } from 'react';
import { useStore } from '../hooks/useStore';
import { Plus, Search, User, ChevronRight, AlertCircle, Filter, DollarSign } from 'lucide-react';
import { Customer } from '../types';

interface CustomerListProps {
  onSelectCustomer: (id: string) => void;
}

const CustomerList: React.FC<CustomerListProps> = ({ onSelectCustomer }) => {
  const { customers, addCustomer, getCustomerSummary, addTransaction } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Add Customer Form State
  const [newCustomer, setNewCustomer] = useState<Partial<Customer>>({
    name: '', email: '', phone: '', creditLimit: 10000, creditTerm: 7, status: 'ACTIVE'
  });
  const [openingBalance, setOpeningBalance] = useState<string>('');

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCustomer.name && newCustomer.email) {
      // 1. Create Customer
      const newId = addCustomer(newCustomer as any);
      
      // 2. Check for Opening Balance
      if (openingBalance && Number(openingBalance) !== 0) {
        addTransaction({
          customerId: newId,
          date: new Date().toISOString().split('T')[0],
          type: 'INVOICE',
          status: 'COMPLETED',
          details: 'Balance Brought Forward',
          totalValue: Number(openingBalance),
          quantity: 0,
          quantityOrdered: 0,
          pricePerLitre: 0,
          deliveryNote: 'OB',
          invoiceNumber: 'OB',
          product: undefined
        });
      }

      setShowAddModal(false);
      setNewCustomer({ name: '', email: '', phone: '', creditLimit: 10000, creditTerm: 7, status: 'ACTIVE' });
      setOpeningBalance('');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <div className="flex justify-between items-end">
        <div>
           <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Customers</h2>
           <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Manage your client base and credit profiles.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all font-medium shadow-lg shadow-slate-200 dark:shadow-none hover:translate-y-[-1px]"
        >
          <Plus className="w-5 h-5" />
          Add Client
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search by name, email or ID..." 
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all shadow-sm text-sm font-medium bg-white dark:bg-slate-800 dark:text-slate-100"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="bg-white dark:bg-slate-800 px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 font-medium shadow-sm transition-colors">
              <Filter className="w-5 h-5" />
              <span className="hidden md:inline">Filter</span>
          </button>
      </div>

      {/* Customer Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.map(customer => {
            const summary = getCustomerSummary(customer.id);
            const isActive = customer.status === 'ACTIVE';
            
            return (
              <div key={customer.id} onClick={() => onSelectCustomer(customer.id)} className="group bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-none transition-all cursor-pointer hover:border-primary-200 dark:hover:border-primary-700 relative overflow-hidden">
                {(summary.isOverdue || summary.isOverLimit) && (
                    <div className="absolute top-0 right-0 p-3">
                         <div className="bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400 rounded-lg p-1.5 animate-pulse">
                            <AlertCircle className="w-5 h-5" />
                         </div>
                    </div>
                )}
                
                <div className="flex items-center gap-4 mb-6">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${isActive ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 group-hover:bg-primary-600 group-hover:text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500'}`}>
                    <User className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 line-clamp-1 tracking-tight">{customer.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                         <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                         <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                            {customer.status === 'ACTIVE' ? 'Active' : 'On Hold'}
                         </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                   <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                       <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase">Limit</span>
                       <span className="text-sm font-bold text-slate-700 dark:text-slate-200">${customer.creditLimit.toLocaleString()}</span>
                   </div>
                   
                   <div className="flex justify-between items-center px-1">
                       <span className="text-sm text-slate-500 dark:text-slate-400">Balance</span>
                       <span className={`text-lg font-bold ${summary.isOverLimit ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>
                           ${summary.balance.toLocaleString()}
                       </span>
                   </div>
                   
                   {/* Mini Progress Bar */}
                   <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                       <div 
                         className={`h-full rounded-full ${summary.isOverLimit ? 'bg-red-500' : 'bg-primary-500'}`} 
                         style={{width: `${Math.min(100, (summary.balance/customer.creditLimit)*100)}%`}}
                        ></div>
                   </div>
                </div>
                
                <div className="mt-6 pt-4 border-t border-slate-50 dark:border-slate-700 flex justify-between items-center">
                    <span className="text-xs font-medium text-slate-400">{customer.creditTerm} Day Terms</span>
                    <div className="flex items-center text-primary-600 dark:text-primary-400 text-sm font-bold group-hover:translate-x-1 transition-transform">
                        Manage <ChevronRight className="w-4 h-4 ml-1" strokeWidth={2.5} />
                    </div>
                </div>
              </div>
            );
        })}
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60]">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-8 animate-fade-in-up">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">New Client Profile</h2>
                <form onSubmit={handleAddSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Company Name</label>
                        <input required type="text" className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                        <input required type="email" className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newCustomer.email} onChange={e => setNewCustomer({...newCustomer, email: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Credit Limit ($)</label>
                            <input required type="number" className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newCustomer.creditLimit} onChange={e => setNewCustomer({...newCustomer, creditLimit: Number(e.target.value)})} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Terms (Days)</label>
                            <select className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newCustomer.creditTerm} onChange={e => setNewCustomer({...newCustomer, creditTerm: Number(e.target.value) as any})}>
                                <option value={7}>7 Days</option>
                                <option value={14}>14 Days</option>
                            </select>
                        </div>
                    </div>

                    {/* Opening Balance Field */}
                    <div className="pt-2 border-t border-slate-50 dark:border-slate-700">
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Balance Brought Forward (Optional)</label>
                        <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input 
                                type="number" 
                                min="0" 
                                step="0.01"
                                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl pl-9 pr-3 py-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all bg-slate-50/50 dark:bg-slate-700/50 text-slate-900 dark:text-white" 
                                placeholder="0.00"
                                value={openingBalance} 
                                onChange={e => setOpeningBalance(e.target.value)} 
                            />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 ml-1">Initial debt amount to be recorded immediately.</p>
                    </div>

                    <div className="flex gap-4 mt-8">
                        <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors">Cancel</button>
                        <button type="submit" className="flex-1 py-3 bg-slate-900 dark:bg-slate-700 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-slate-600 font-bold shadow-lg shadow-slate-200 dark:shadow-none transition-all">Create Profile</button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default CustomerList;