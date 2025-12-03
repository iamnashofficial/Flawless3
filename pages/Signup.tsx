import React, { useState } from 'react';
import { useStore } from '../hooks/useStore';
import { Fuel, Mail, Lock, User, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react';

interface SignupProps {
  onNavigateToLogin: () => void;
}

const Signup: React.FC<SignupProps> = ({ onNavigateToLogin }) => {
  const { signup } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
    }

    const success = signup(name, email, password);
    if (success) {
      setShowSuccess(true);
    } else {
      setError('An account with this email already exists.');
    }
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-slate-900/90 flex items-center justify-center p-6 backdrop-blur-sm z-50 fixed inset-0">
         <div className="bg-white rounded-3xl p-10 max-w-sm w-full text-center animate-fade-in-up shadow-2xl">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Account Created!</h2>
            <p className="text-slate-500 mb-8">Your profile has been successfully set up. Please sign in to access your dashboard.</p>
            <button 
              onClick={onNavigateToLogin}
              className="w-full bg-slate-900 text-white py-3.5 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-lg"
            >
              Go to Sign In
            </button>
         </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up flex flex-col">
        
        {/* Header */}
        <div className="p-10 bg-slate-50 border-b border-slate-100 flex flex-col items-center text-center">
            <div className="bg-primary-600 p-3.5 rounded-2xl shadow-lg shadow-primary-500/30 mb-4">
               <Fuel className="w-8 h-8 text-white" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Account</h1>
            <p className="text-slate-500 text-sm mt-1">Get started with Flawless today.</p>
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
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                    <div className="relative group">
                       <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors w-5 h-5" />
                       <input 
                          type="text" 
                          required
                          value={name}
                          onChange={e => setName(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl pl-12 pr-4 py-3.5 text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all font-medium text-slate-700 bg-slate-50/50 focus:bg-white"
                          placeholder="John Doe"
                        />
                    </div>
                </div>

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
                          placeholder="Create a password"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Confirm Password</label>
                    <div className="relative group">
                       <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors w-5 h-5" />
                       <input 
                          type="password" 
                          required
                          value={confirmPassword}
                          onChange={e => setConfirmPassword(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl pl-12 pr-4 py-3.5 text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all font-medium text-slate-700 bg-slate-50/50 focus:bg-white"
                          placeholder="Confirm your password"
                        />
                    </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full bg-primary-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-700 transition-all shadow-xl shadow-primary-500/20 hover:translate-y-[-1px] group mt-4"
                >
                  Create Account
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
            </form>

            <div className="mt-8 text-center">
                <p className="text-sm text-slate-500 font-medium">
                    Already have an account? {' '}
                    <button onClick={onNavigateToLogin} className="text-slate-800 font-bold hover:text-slate-900 hover:underline">
                        Sign In
                    </button>
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;