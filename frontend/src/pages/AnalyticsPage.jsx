import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AnalyticsPage() {
  const { theme } = useTheme();

  // Mock progression analytics data
  const data = [
    { name: 'Week 1', performance: 65, attendance: 90 },
    { name: 'Week 2', performance: 70, attendance: 92 },
    { name: 'Week 3', performance: 68, attendance: 91 },
    { name: 'Week 4', performance: 78, attendance: 95 },
    { name: 'Week 5', performance: 85, attendance: 98 },
    { name: 'Week 6', performance: 88, attendance: 97 },
    { name: 'Week 7', performance: 92, attendance: 99 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">Analytics Center</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Real-time performance metrics and pipeline monitoring.</p>
        </div>
        <div className="mt-4 md:mt-0 px-4 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm shadow-sm">
          Theme Status: <span className="font-semibold text-indigo-500 dark:text-cyan-400 capitalize">{theme} Mode</span>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Adaptive Cohort Performance Matrix</h3>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorPerf" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#22D3EE" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1E293B' : '#E2E8F0'} />
              <XAxis dataKey="name" stroke={theme === 'dark' ? '#94A3B8' : '#64748B'} />
              <YAxis stroke={theme === 'dark' ? '#94A3B8' : '#64748B'} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                  borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
                  color: theme === 'dark' ? '#F8FAFC' : '#0F172A',
                  borderRadius: '12px'
                }} 
              />
              <Area type="monotone" dataKey="performance" name="Performance Score" stroke="#6366F1" fillOpacity={1} fill="url(#colorPerf)" strokeWidth={2} />
              <Area type="monotone" dataKey="attendance" name="Attendance Rate" stroke="#22D3EE" fillOpacity={1} fill="url(#colorAtt)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
