import React, { useState } from 'react';
import { User, Bell, Shield, Database, Save, RefreshCw, Trash2, Mail, Lock, CheckCircle, Palette, Moon, Sun } from 'lucide-react';
import { useStore, AppTheme } from '../hooks/useStore';

const Settings: React.FC = () => {
  const { currentUser, updateUserProfile, theme, setTheme, isDarkMode, toggleDarkMode } = useStore();
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'APPEARANCE' | 'NOTIFICATIONS' | 'SECURITY' | 'DATA'>('PROFILE');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Form States
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [password, setPassword] = useState(currentUser?.password || '');
  const [newPassword, setNewPassword] = useState('');

  // Prefs
  const [notificationState, setNotificationState] = useState({
    overdue: true,
    dailyReport: false,
    systemUpdates: true
  });

  const handleSaveProfile = () => {
    setLoading(true);
    setTimeout(() => {
      updateUserProfile({ name, email });
      setLoading(false);
      showSuccess("Profile updated successfully");
    }, 800);
  };

  const handleUpdatePassword = () => {
    if (!newPassword) return;
    setLoading(true);
    setTimeout(() => {
      updateUserProfile({ password: newPassword });
      setNewPassword('');
      setPassword(newPassword); // Update local state for consistency (simulated)
      setLoading(false);
      showSuccess("Password changed successfully");
    }, 800);
  };

  const showSuccess = (msg: string) => {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleResetData = () => {
    if (window.confirm("Are you sure? This will delete all customers and transactions and restore the default demo data. This action cannot be undone.")) {
      // Keep session but clear data
      const session = localStorage.getItem('flawless_session');
      const users = localStorage.getItem('flawless_users');
      const theme = localStorage.getItem('flawless_theme');
      const darkMode = localStorage.getItem('flawless_dark_mode');

      localStorage.clear();
      
      // Restore auth & prefs
      if (session) localStorage.setItem('flawless_session', session);
      if (users) localStorage.setItem('flawless_users', users);
      if (theme) localStorage.setItem('flawless_theme', theme);
      if (darkMode) localStorage.setItem('flawless_dark_mode', darkMode);
      
      window.location.reload();
    }
  };

  const getInitials = (n: string) => n.split(' ').map(x => x[0]).join('').toUpperCase().substring(0, 2);

  const themeColors: Record<AppTheme, string> = {
      SKY: 'bg-sky-500',
      INDIGO: 'bg-indigo-500',
      EMERALD: 'bg-emerald-500',
      VIOLET: 'bg-violet-500',
      ROSE: 'bg-rose-500',
      AMBER: 'bg-amber-500',
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Settings</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Manage your profile, preferences, and system data.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left Column: Navigation / Tabs */}
        <div className="space-y-6">
           <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/50 flex items-center justify-center text-primary-600 dark:text-primary-400 font-bold text-2xl border border-primary-200 dark:border-primary-800">
                  {currentUser ? getInitials(currentUser.name) : 'U'}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100">{currentUser?.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Administrator</p>
                </div>
              </div>
              <div className="space-y-1">
                 <button 
                    onClick={() => setActiveTab('PROFILE')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'PROFILE' ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                 >
                    <User className="w-4 h-4" /> Profile Information
                 </button>
                 <button 
                    onClick={() => setActiveTab('APPEARANCE')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'APPEARANCE' ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                 >
                    <Palette className="w-4 h-4" /> Appearance
                 </button>
                 <button 
                    onClick={() => setActiveTab('NOTIFICATIONS')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'NOTIFICATIONS' ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                 >
                    <Bell className="w-4 h-4" /> Notifications
                 </button>
                 <button 
                    onClick={() => setActiveTab('SECURITY')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'SECURITY' ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                 >
                    <Shield className="w-4 h-4" /> Security
                 </button>
                 <button 
                    onClick={() => setActiveTab('DATA')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'DATA' ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                 >
                    <Database className="w-4 h-4" /> Data Management
                 </button>
              </div>
           </div>

           <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-6 text-white shadow-lg">
              <h3 className="font-bold text-lg mb-2">Flawless Pro</h3>
              <p className="text-primary-100 text-sm mb-4">You are currently using the premium version of the account management suite.</p>
              <div className="text-xs font-mono bg-white/10 inline-block px-2 py-1 rounded">v2.5.0-stable</div>
           </div>
        </div>

        {/* Right Column: Content Forms */}
        <div className="xl:col-span-2 space-y-8 min-h-[500px]">
           
           {successMsg && (
               <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-100 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 px-4 py-3 rounded-xl flex items-center gap-2 animate-fade-in">
                   <CheckCircle className="w-5 h-5" />
                   <span className="text-sm font-bold">{successMsg}</span>
               </div>
           )}

           {/* Profile Section */}
           {activeTab === 'PROFILE' && (
               <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 animate-fade-in">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                     <User className="w-5 h-5 text-slate-400" />
                     Personal Information
                  </h3>
                  <div className="space-y-6">
                     <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all font-medium text-slate-700 dark:text-slate-200 dark:bg-slate-700" />
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                        <div className="relative">
                           <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                           <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full border border-slate-200 dark:border-slate-600 rounded-xl pl-10 pr-3 py-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all font-medium text-slate-700 dark:text-slate-200 dark:bg-slate-700" />
                        </div>
                     </div>
                  </div>
                  <div className="mt-8 flex justify-end">
                     <button 
                        onClick={handleSaveProfile}
                        disabled={loading}
                        className="flex items-center gap-2 bg-slate-900 dark:bg-slate-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-800 dark:hover:bg-slate-600 transition-all shadow-lg shadow-slate-200 dark:shadow-none disabled:opacity-70"
                     >
                        {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Changes
                     </button>
                  </div>
               </div>
           )}

           {/* Appearance Section */}
           {activeTab === 'APPEARANCE' && (
               <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 animate-fade-in">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                     <Palette className="w-5 h-5 text-slate-400" />
                     Theme & Display
                  </h3>
                  
                  <div className="space-y-8">
                      {/* Dark Mode Toggle */}
                      <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-100 dark:border-slate-700">
                          <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-slate-700 text-yellow-400' : 'bg-slate-200 text-slate-500'}`}>
                                  {isDarkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                              </div>
                              <div>
                                  <div className="font-bold text-slate-700 dark:text-slate-200 text-sm">Dark Mode</div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Switch between light and dark themes.</div>
                              </div>
                          </div>
                          <button 
                              onClick={toggleDarkMode}
                              className={`w-14 h-7 rounded-full p-1 transition-colors duration-300 focus:outline-none ${isDarkMode ? 'bg-primary-600' : 'bg-slate-300'}`}
                          >
                              <div className={`w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-300 ${isDarkMode ? 'translate-x-7' : 'translate-x-0'}`}></div>
                          </button>
                      </div>

                      {/* Color Theme Selector */}
                      <div>
                          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">Accent Color</label>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                              {(Object.keys(themeColors) as AppTheme[]).map((t) => (
                                  <button
                                      key={t}
                                      onClick={() => setTheme(t)}
                                      className={`group relative h-12 rounded-xl flex items-center justify-center transition-all ${themeColors[t]} ${theme === t ? 'ring-4 ring-offset-2 ring-primary-300 dark:ring-offset-slate-800' : 'hover:opacity-90'}`}
                                  >
                                      {theme === t && <CheckCircle className="w-5 h-5 text-white animate-fade-in" />}
                                      <span className="absolute -bottom-6 text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">{t}</span>
                                  </button>
                              ))}
                          </div>
                      </div>
                  </div>
               </div>
           )}

           {/* Notifications */}
           {activeTab === 'NOTIFICATIONS' && (
               <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 animate-fade-in">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                     <Bell className="w-5 h-5 text-slate-400" />
                     Notification Preferences
                  </h3>
                  <div className="space-y-4">
                     <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-100 dark:border-slate-700">
                        <div>
                           <div className="font-bold text-slate-700 dark:text-slate-200 text-sm">Overdue Account Alerts</div>
                           <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Get notified immediately when a customer exceeds terms.</div>
                        </div>
                        <div 
                            className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${notificationState.overdue ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                            onClick={() => setNotificationState(p => ({...p, overdue: !p.overdue}))}
                        >
                            <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${notificationState.overdue ? 'translate-x-6' : 'translate-x-0'}`}></div>
                        </div>
                     </div>

                     <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-100 dark:border-slate-700">
                        <div>
                           <div className="font-bold text-slate-700 dark:text-slate-200 text-sm">Daily Sales Summary</div>
                           <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Receive an email digest of daily transaction totals.</div>
                        </div>
                        <div 
                            className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${notificationState.dailyReport ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                            onClick={() => setNotificationState(p => ({...p, dailyReport: !p.dailyReport}))}
                        >
                            <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${notificationState.dailyReport ? 'translate-x-6' : 'translate-x-0'}`}></div>
                        </div>
                     </div>
                  </div>
               </div>
           )}

           {/* Security */}
           {activeTab === 'SECURITY' && (
               <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 animate-fade-in">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                     <Lock className="w-5 h-5 text-slate-400" />
                     Security Settings
                  </h3>
                  <div className="space-y-6">
                     <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Current Password</label>
                        <input type="password" disabled value={password} className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm bg-slate-50 dark:bg-slate-700 text-slate-400" />
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">New Password</label>
                        <input 
                            type="password" 
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            placeholder="Enter new password"
                            className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all font-medium text-slate-700 dark:text-slate-200 dark:bg-slate-700 dark:placeholder-slate-500" 
                        />
                     </div>
                  </div>
                  <div className="mt-8 flex justify-end">
                     <button 
                        onClick={handleUpdatePassword}
                        disabled={loading || !newPassword}
                        className="flex items-center gap-2 bg-slate-900 dark:bg-slate-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-800 dark:hover:bg-slate-600 transition-all shadow-lg shadow-slate-200 dark:shadow-none disabled:opacity-50"
                     >
                        {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                        Update Password
                     </button>
                  </div>
               </div>
           )}

           {/* Data Management */}
           {activeTab === 'DATA' && (
               <div className="bg-red-50 dark:bg-red-900/20 p-8 rounded-2xl border border-red-100 dark:border-red-900/50 animate-fade-in">
                  <h3 className="text-lg font-bold text-red-900 dark:text-red-400 mb-2 flex items-center gap-2">
                     <Database className="w-5 h-5" />
                     System Data Reset
                  </h3>
                  <p className="text-sm text-red-700/80 dark:text-red-400/80 mb-6 leading-relaxed">
                     Resetting the system will clear all locally stored customers, transactions, and settings. 
                     The application will revert to the initial demo state, but you will remain logged in. This action cannot be undone.
                  </p>
                  <button 
                     onClick={handleResetData}
                     className="flex items-center gap-2 bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 px-6 py-2.5 rounded-xl font-bold text-sm border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all shadow-sm"
                  >
                     <Trash2 className="w-4 h-4" />
                     Factory Reset Data
                  </button>
               </div>
           )}

        </div>
      </div>
    </div>
  );
};

export default Settings;