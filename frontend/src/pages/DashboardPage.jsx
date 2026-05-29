import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { BookOpen, Users, TrendingUp, Award } from 'lucide-react';

export default function DashboardPage() {
  const { theme } = useTheme();

  const stats = [
    { name: 'Active Courses', value: '12', icon: BookOpen, color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50' },
    { name: 'Total Students', value: '1,248', icon: Users, color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/50' },
    { name: 'Completion Rate', value: '94.2%', icon: TrendingUp, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50' },
    { name: 'Avg Score', value: '88.5%', icon: Award, color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome back to your learning command center.</p>
        </div>
        <div className="mt-4 md:mt-0 px-4 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm shadow-sm">
          Theme Status: <span className="font-semibold text-indigo-500 dark:text-cyan-400 capitalize">{theme} Mode</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.name} className="relative overflow-hidden bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
            <div className="flex items-center">
              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">{stat.name}</dt>
                  <dd className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stat.value}</dd>
                </dl>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-br from-[#6366F1]/5 to-[#22D3EE]/5 dark:from-[#6366F1]/10 dark:to-[#22D3EE]/10 border border-slate-200 dark:border-slate-800/80 p-8 rounded-3xl relative overflow-hidden">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Enterprise Adaptive Learning Engine</h2>
          <p className="text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
            EDUPLUS coordinates active neural recommender models with adaptive state machine feedback loops to tailor curriculum delivery based on individual student competency layers.
          </p>
        </div>
        <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-radial-gradient opacity-10 hidden md:block" />
      </div>
    </div>
  );
}
