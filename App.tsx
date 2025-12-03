import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import CustomerList from './pages/CustomerList';
import CustomerDetail from './pages/CustomerDetail';
import SupplierList from './pages/SupplierList';
import SupplierDetail from './pages/SupplierDetail';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import HelpCenter from './pages/HelpCenter';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { useStore } from './hooks/useStore';

const App: React.FC = () => {
  const { currentUser } = useStore();
  const [authPage, setAuthPage] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');

  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);

  if (!currentUser) {
    if (authPage === 'LOGIN') {
      return <Login onNavigateToSignup={() => setAuthPage('SIGNUP')} />;
    } else {
      return <Signup onNavigateToLogin={() => setAuthPage('LOGIN')} />;
    }
  }

  const navigateTo = (page: string) => {
    setCurrentPage(page);
    if (page !== 'customers') setSelectedCustomerId(null);
    if (page !== 'suppliers') setSelectedSupplierId(null);
  };

  const handleSelectCustomer = (id: string) => {
    setSelectedCustomerId(id);
    setCurrentPage('customer_detail');
  };

  const handleSelectSupplier = (id: string) => {
    setSelectedSupplierId(id);
    setCurrentPage('supplier_detail');
  };

  return (
    <div className="flex h-screen bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
      <Sidebar currentPage={currentPage} onNavigate={navigateTo} />
      
      <main className="flex-1 ml-72 p-8 overflow-y-auto h-full scroll-smooth">
        <div className="max-w-[1600px] mx-auto">
          {currentPage === 'dashboard' && <Dashboard />}
          
          {currentPage === 'customers' && <CustomerList onSelectCustomer={handleSelectCustomer} />}
          {currentPage === 'customer_detail' && selectedCustomerId && (
            <CustomerDetail 
              customerId={selectedCustomerId} 
              onBack={() => navigateTo('customers')} 
            />
          )}

          {currentPage === 'suppliers' && <SupplierList onSelectSupplier={handleSelectSupplier} />}
          {currentPage === 'supplier_detail' && selectedSupplierId && (
            <SupplierDetail
              supplierId={selectedSupplierId}
              onBack={() => navigateTo('suppliers')}
            />
          )}

          {currentPage === 'analytics' && <Analytics />}
          {currentPage === 'settings' && <Settings />}
          {currentPage === 'help' && <HelpCenter />}
        </div>
      </main>
    </div>
  );
};

export default App;