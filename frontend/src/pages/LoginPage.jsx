import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../utils/apiClient';
import { Sparkles, Mail, Lock, User as UserIcon, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isLogin) {
        console.log(`[LoginPage] Triggering login for: ${email}`);
        await login(email, password);
      } else {
        console.log(`[LoginPage] Triggering registration for: ${email}`);
        await apiClient.post('/api/v1/auth/register', {
          email,
          full_name: fullName,
          password,
          role: 'student'
        });
        setSuccessMsg('Account created successfully! Proceeding to login...');
        
        // Auto-login after successful registration
        setTimeout(async () => {
          try {
            await login(email, password);
          } catch (err) {
            setIsLogin(true);
            setLoading(false);
          }
        }, 1500);
      }
    } catch (err) {
      console.error('[LoginPage] Operations failed', err);
      const detail = err.response?.data?.detail;
      setErrorMsg(
        typeof detail === 'string' 
          ? detail 
          : detail?.detail || 'An unexpected authentication error occurred. Please try again.'
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0F172A] p-4 transition-colors duration-300">
      
      {/* Container Card */}
      <div className="max-w-4xl w-full bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2 min-h-[500px]">
        
        {/* Left Side: Brand & Visuals */}
        <div className="hidden md:flex flex-col justify-between p-10 bg-gradient-to-tr from-[#6366F1] to-[#22D3EE] text-white relative">
          <div className="flex items-center space-x-2">
            <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-black tracking-tight uppercase">EDUPLUS</span>
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl font-black leading-tight tracking-tight">
              Adaptive Cognitive Learning Framework.
            </h2>
            <p className="text-sm text-indigo-100 leading-relaxed font-medium">
              Synchronize student behaviors in real time. Model comprehension metrics using active background telemetry pipelines.
            </p>
          </div>

          <span className="text-xs text-indigo-200 font-semibold">
            Sprint 4 Production Release · v0.4.0
          </span>
          
          {/* Accent decoration rings */}
          <div className="absolute top-1/2 right-0 h-64 w-64 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        </div>

        {/* Right Side: Authentication Forms */}
        <div className="p-8 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              {isLogin ? 'Welcome back' : 'Create account'}
            </h3>
            <p className="text-xs text-slate-450 dark:text-slate-500">
              {isLogin ? 'Access your diagnostic training modules.' : 'Register user context mapping weights.'}
            </p>
          </div>

          {/* Error and Success Signals */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/20 text-xs font-bold text-red-600 dark:text-red-400 border border-red-200/20 dark:border-red-900/30">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-200/20 dark:border-emerald-900/30">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Full Name (Registration only) */}
            {!isLogin && (
              <div className="space-y-1 text-left">
                <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-500 tracking-wider">Full Name</label>
                <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800 focus-within:border-indigo-500 transition-colors">
                  <UserIcon className="h-4.5 w-4.5 text-slate-400" />
                  <input
                    required
                    type="text"
                    placeholder="Enter your name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="bg-transparent border-none outline-none text-xs w-full text-slate-700 dark:text-white placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            {/* Email Address */}
            <div className="space-y-1 text-left">
              <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-500 tracking-wider">Email Address</label>
              <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800 focus-within:border-indigo-500 transition-colors">
                <Mail className="h-4.5 w-4.5 text-slate-400" />
                <input
                  required
                  type="email"
                  placeholder="name@eduplus.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-transparent border-none outline-none text-xs w-full text-slate-700 dark:text-white placeholder-slate-400"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1 text-left">
              <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-500 tracking-wider">Password</label>
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800 focus-within:border-indigo-500 transition-colors">
                <div className="flex items-center space-x-2 w-full">
                  <Lock className="h-4.5 w-4.5 text-slate-400" />
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-transparent border-none outline-none text-xs w-full text-slate-700 dark:text-white placeholder-slate-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-[#6366F1] text-white disabled:opacity-50 hover:opacity-95 font-bold text-xs shadow-lg shadow-indigo-500/20 transition-all cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>{isLogin ? 'Sign In' : 'Sign Up'}</span>
              )}
            </button>

          </form>

          {/* Form Switch Footer */}
          <div className="text-center">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="text-xs font-semibold text-indigo-500 hover:text-indigo-650 dark:text-cyan-400 dark:hover:text-cyan-300"
            >
              {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
