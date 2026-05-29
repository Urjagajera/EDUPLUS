import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import ThemeToggleButton from './ThemeToggleButton';

export default function Layout() {
  const location = useLocation();
  
  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0F172A] dark:text-slate-100 transition-colors duration-300">
      {/* Header glassmorphism */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link to="/" className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-[#6366F1] to-[#22D3EE] bg-clip-text text-transparent hover:opacity-90 transition-opacity">
              EDUPLUS
            </Link>
            <nav className="hidden md:flex space-x-1">
              <Link 
                to="/" 
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive('/') 
                    ? 'bg-slate-100 text-indigo-600 dark:bg-slate-900 dark:text-cyan-400' 
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white text-slate-500 dark:text-slate-400'
                }`}
              >
                Dashboard
              </Link>
              <Link 
                to="/student/123" 
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive('/student') 
                    ? 'bg-slate-100 text-indigo-600 dark:bg-slate-900 dark:text-cyan-400' 
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white text-slate-500 dark:text-slate-400'
                }`}
              >
                Student Profile
              </Link>
              <Link 
                to="/analytics" 
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive('/analytics') 
                    ? 'bg-slate-100 text-indigo-600 dark:bg-slate-900 dark:text-cyan-400' 
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white text-slate-500 dark:text-slate-400'
                }`}
              >
                Analytics
              </Link>
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <ThemeToggleButton />
          </div>
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        <Outlet />
      </main>
    </div>
  );
}
