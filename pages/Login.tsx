import React, { useState } from 'react';
import { useStore } from '../hooks/useStore';
import { Fuel, Mail, Lock, ArrowRight, AlertCircle, Loader } from 'lucide-react';

interface LoginProps {
  onNavigateToSignup: () => void;
}

const Login: React.FC<LoginProps> = ({ onNavigateToSignup }) => {
  const { login } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    // Slight delay to mimic network request and show loading state
    setTimeout(() => {
        const success = login(email, password);
        if (!success) {
            setError('Invalid email or password. Please try again.');
            setIsLoading(false);
        }
        // If success, global state updates and App redirects instantly
    }, 600);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up flex flex-col">
        
        {/* Header */}
        <div className="p-10 bg-slate-50 border-b border-slate-100 flex flex-col items-center text-center">
            <div className="bg-primary-600 p-3.5 rounded-2xl shadow-lg shadow-primary-500/30 mb-4">
               <Fuel className="w-8 h-8 text-white" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome Back</h1>
            <p className="text-slate-500 text-sm mt-1">Sign in to Flawless Account Management</p>
        </div>

        {/* Form */}
        <div className="p-10">
            {error && (
                <div className="mb-6 bg-red-50 border border-red-100 text-red-600 text-sm p-3 rounded-xl flex items-center gap-2 animate-fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
                    <div className="relative group">
                       <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors w-5 h-5" />
                       <input 
                          type="email" 
                          required
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl pl-12 pr-4 py-3.5 text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all font-medium text-slate-700 bg-slate-50/50 focus:bg-white"
                          placeholder="name@company.com"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password</label>
                    <div className="relative group">
                       <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors w-5 h-5" />
                       <input 
                          type="password" 
                          required
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl pl-12 pr-4 py-3.5 text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all font-medium text-slate-700 bg-slate-50/50 focus:bg-white"
                          placeholder="••••••••"
                        />
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer group">
                        <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer" />
                        <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-700 transition-colors">Remember me</span>
                    </label>
                    <a href="#" className="text-xs font-bold text-primary-600 hover:text-primary-700 hover:underline">Forgot Password?</a>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 hover:translate-y-[-1px] group disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" /> Signing In...
                    </>
                  ) : (
                    <>
                      Sign In to Dashboard
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
            </form>

            <div className="mt-8 text-center">
                <p className="text-sm text-slate-500 font-medium">
                    Don't have an account? {' '}
                    <button onClick={onNavigateToSignup} className="text-primary-600 font-bold hover:text-primary-700 hover:underline">
                        Create Profile
                    </button>
                </p>
            </div>
        </div>
      </div>
      
      {/* Footer / Credits */}
      <div className="fixed bottom-6 text-slate-500 text-xs font-medium opacity-50">
        © {new Date().getFullYear()} Flawless Systems. All rights reserved.
      </div>
    </div>
  );
};

export default Login;