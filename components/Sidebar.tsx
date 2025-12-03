import React from 'react';
import { LayoutDashboard, Users, Settings, Fuel, BarChart3, HelpCircle, LogOut, Truck } from 'lucide-react';
import { useStore } from '../hooks/useStore';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  const { currentUser, logout } = useStore();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  const secondaryItems = [
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'help', label: 'Help Center', icon: HelpCircle },
  ];

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <div className="w-72 bg-white dark:bg-slate-900 h-full fixed left-0 top-0 border-r border-slate-100 dark:border-slate-800 flex flex-col z-50 transition-colors duration-300">
      {/* Brand Header */}
      <div className="p-8 flex items-center gap-3">
        <div className="bg-primary-600 p-2.5 rounded-xl shadow-lg shadow-primary-500/30">
          <Fuel className="w-6 h-6 text-white" strokeWidth={2.5} />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-none">Flawless</h1>
          <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-1 uppercase tracking-wider">Account Management</p>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 px-4 space-y-1 overflow-y-auto py-4">
        <p className="px-4 text-xs font-semibold text-slate-400 dark:text-slate-600 uppercase tracking-wider mb-2">Main Menu</p>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${
              currentPage === item.id
                ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <item.icon className={`w-5 h-5 transition-colors ${currentPage === item.id ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'}`} />
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Secondary Navigation */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800">
        <p className="px-4 text-xs font-semibold text-slate-400 dark:text-slate-600 uppercase tracking-wider mb-2">System</p>
        <div className="space-y-1">
          {secondaryItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${
                currentPage === item.id
                  ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <item.icon className={`w-5 h-5 transition-colors ${currentPage === item.id ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'}`} />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </div>
        
        <div className="mt-6 px-4">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-primary-700 dark:text-primary-400 font-bold text-xs">
                        {currentUser ? getInitials(currentUser.name) : 'U'}
                    </div>
                    <div className="overflow-hidden">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{currentUser?.name || 'User'}</div>
                        <div className="text-[10px] text-slate-400 truncate">{currentUser?.email || 'admin@flawless.app'}</div>
                    </div>
                </div>
                <button 
                  onClick={logout}
                  className="w-full flex items-center justify-center gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 hover:border-red-100 dark:hover:border-red-800 transition-colors"
                >
                  <LogOut className="w-3 h-3" /> Sign Out
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;