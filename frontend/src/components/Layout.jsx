import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import ThemeToggleButton from './ThemeToggleButton';
import { 
  LayoutDashboard, 
  Users, 
  LineChart, 
  BookOpen, 
  Settings as SettingsIcon, 
  Menu, 
  ChevronLeft, 
  ChevronRight,
  Search,
  Bell,
  LogOut,
  Sparkles
} from 'lucide-react';

export default function Layout() {
  const location = useLocation();
  const { theme } = useTheme();
  const { user, logout, isAuthenticated } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Students', path: '/student/jane-doe', icon: Users },
    { name: 'Analytics', path: '/analytics', icon: LineChart },
    { name: 'Lesson Demo', path: '/lesson', icon: BookOpen },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900 dark:bg-[#0F172A] dark:text-slate-100 transition-colors duration-300">
      
      {/* 1. LEFT SIDEBAR */}
      <aside 
        className={`fixed md:sticky top-0 left-0 h-screen z-40 bg-white border-r border-slate-200/80 dark:bg-[#0B0F19] dark:border-slate-800/80 transition-all duration-300 flex flex-col justify-between ${
          isCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div>
          {/* Sidebar Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800/50">
            <Link to="/" className="flex items-center space-x-2.5 overflow-hidden">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#6366F1] to-[#22D3EE] flex items-center justify-center shadow-md shadow-indigo-500/20">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              {!isCollapsed && (
                <span className="text-xl font-black tracking-tight bg-gradient-to-r from-[#6366F1] to-[#22D3EE] bg-clip-text text-transparent">
                  EDUPLUS
                </span>
              )}
            </Link>
            
            {/* Collapse Trigger (Desktop Only) */}
            <button 
              onClick={() => setIsCollapsed(!isCollapsed)} 
              className="hidden md:flex h-6 w-6 rounded-lg border border-slate-200 dark:border-slate-800 items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
            >
              {isCollapsed ? <ChevronRight className="h-4.5 w-4.5" /> : <ChevronLeft className="h-4.5 w-4.5" />}
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative ${
                    active 
                      ? 'bg-gradient-to-r from-indigo-50/80 to-indigo-100/30 text-indigo-600 dark:from-indigo-950/40 dark:to-cyan-950/10 dark:text-cyan-400 border-l-2 border-indigo-500' 
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900/60 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <item.icon className={`h-5 w-5 transition-transform group-hover:scale-105 duration-200 ${active ? 'text-indigo-600 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500'}`} />
                  {!isCollapsed && <span>{item.name}</span>}
                  
                  {/* Tooltip on Collapsed */}
                  {isCollapsed && (
                    <div className="absolute left-16 bg-slate-900 text-white text-xs px-2 py-1.5 rounded-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity delay-200 z-50 shadow-lg whitespace-nowrap">
                      {item.name}
                    </div>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer (Logout Block) */}
        {isAuthenticated && (
          <div className="p-3 border-t border-slate-100 dark:border-slate-800/50">
            <button
              onClick={logout}
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50/60 dark:hover:bg-red-950/20 transition-all group relative"
            >
              <LogOut className="h-5 w-5 text-red-400 transition-transform group-hover:translate-x-0.5 duration-200" />
              {!isCollapsed && <span>Sign Out</span>}
              
              {isCollapsed && (
                <div className="absolute left-16 bg-red-900 text-white text-xs px-2 py-1.5 rounded-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity delay-200 z-50 shadow-lg whitespace-nowrap">
                  Sign Out
                </div>
              )}
            </button>
          </div>
        )}
      </aside>

      {/* 2. MAIN WORKING PLATFORM */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Glassmorphic Navbar */}
        <header className="h-16 border-b border-slate-200/80 bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-md sticky top-0 z-30 transition-all flex items-center justify-between px-6 sm:px-8">
          
          {/* Left search bar mock */}
          <div className="hidden sm:flex items-center space-x-2.5 bg-slate-100 dark:bg-slate-900 px-3.5 py-1.5 rounded-xl border border-slate-200/30 dark:border-slate-800/30 w-72">
            <Search className="h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search cognitive profiles..." 
              className="bg-transparent border-none outline-none text-xs w-full text-slate-600 dark:text-slate-300 placeholder-slate-400" 
            />
          </div>

          <div className="flex sm:hidden">
            <span className="text-lg font-black tracking-tight bg-gradient-to-r from-[#6366F1] to-[#22D3EE] bg-clip-text text-transparent">
              EDUPLUS
            </span>
          </div>

          {/* Right Tools Area */}
          <div className="flex items-center space-x-4">
            
            {/* Theme toggle */}
            <ThemeToggleButton />

            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900/60 relative transition-all"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-red-500 border-2 border-white dark:border-[#0F172A]" />
              </button>

              {/* Notification Popover */}
              {showNotifications && (
                <div className="absolute right-0 mt-2.5 w-80 rounded-2xl bg-white border border-slate-200 dark:bg-[#0B0F19] dark:border-slate-800 shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/50 flex justify-between items-center">
                    <span className="font-bold text-sm">Notifications</span>
                    <span className="text-xs text-indigo-500 font-medium cursor-pointer">Mark all as read</span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-64 overflow-y-auto">
                    <div className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-900/40 text-xs transition-colors">
                      <p className="font-medium text-slate-800 dark:text-slate-200">Sara Connor flagged "At-Risk"</p>
                      <p className="text-slate-400 mt-0.5">Quiz completion rate dropped below 60%.</p>
                    </div>
                    <div className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-900/40 text-xs transition-colors">
                      <p className="font-medium text-slate-800 dark:text-slate-200">ML Engine complete</p>
                      <p className="text-slate-400 mt-0.5">Jane Doe re-classified as "Visual Spatial".</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />

            {/* Profile Avatar Card */}
            <div className="flex items-center space-x-3">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#6366F1] to-[#22D3EE] flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-500/10">
                {user ? user.full_name.split(' ').map(n=>n[0]).join('') : 'JD'}
              </div>
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-xs font-bold leading-none">{user ? user.full_name : 'Jane Doe'}</span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 font-semibold uppercase tracking-wider">
                  {user ? user.role : 'Student'}
                </span>
              </div>
            </div>

          </div>
        </header>

        {/* Page Content viewport */}
        <main className="flex-1 p-6 sm:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

    </div>
  );
}
