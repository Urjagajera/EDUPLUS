import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart, 
  Pie, 
  Cell
} from 'recharts';
import { 
  activeStudentsSparkline, 
  sessionDurationSparkline, 
  quizCompletionSparkline, 
  atRiskSparkline,
  dailyEngagementData,
  learningStyleDistribution,
  recentSessions
} from '../utils/mockData';
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Clock, 
  Percent, 
  AlertTriangle,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DashboardPage() {
  const { theme } = useTheme();

  const kpis = [
    {
      id: 'active-students',
      label: 'Active Students',
      value: '1,248',
      delta: '+4.2%',
      isPositive: true,
      sparkData: activeStudentsSparkline,
      color: '#6366F1',
      gradientId: 'studentsGrad',
      icon: Users,
      iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500'
    },
    {
      id: 'avg-duration',
      label: 'Avg Session Duration',
      value: '22.4m',
      delta: '+8.1%',
      isPositive: true,
      sparkData: sessionDurationSparkline,
      color: '#22D3EE',
      gradientId: 'durationGrad',
      icon: Clock,
      iconBg: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-500'
    },
    {
      id: 'quiz-rate',
      label: 'Quiz Completion',
      value: '94.2%',
      delta: '+2.5%',
      isPositive: true,
      sparkData: quizCompletionSparkline,
      color: '#10B981',
      gradientId: 'quizGrad',
      icon: Percent,
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500'
    },
    {
      id: 'at-risk',
      label: 'At-Risk Students',
      value: '8',
      delta: '-12.4%',
      isPositive: true, // Decreasing at-risk is positive!
      sparkData: atRiskSparkline,
      color: '#EF4444',
      gradientId: 'riskGrad',
      icon: AlertTriangle,
      iconBg: 'bg-red-50 dark:bg-red-950/40 text-red-500'
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* 1. Dashboard Heading */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight">Executive Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Real-time cohort telemetry insights and adaptive diagnostics.</p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center space-x-3">
          <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/50 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40">
            <span className="h-2 w-2 rounded-full bg-emerald-500 mr-2 animate-pulse" />
            Adaptive Pipelines Active
          </span>
        </div>
      </div>

      {/* 2. KPI Sparkline Cards Row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div 
            key={kpi.id} 
            className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 relative overflow-hidden"
          >
            {/* Card Info Header */}
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  {kpi.label}
                </span>
                <div className="flex items-baseline space-x-2">
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {kpi.value}
                  </span>
                  <span className={`inline-flex items-center text-xs font-bold ${
                    kpi.isPositive ? 'text-emerald-500' : 'text-red-500'
                  }`}>
                    {kpi.isPositive ? <TrendingUp className="h-3 w-3 mr-0.5" /> : <TrendingDown className="h-3 w-3 mr-0.5" />}
                    {kpi.delta}
                  </span>
                </div>
              </div>
              <div className={`p-2.5 rounded-xl ${kpi.iconBg}`}>
                <kpi.icon className="h-5 w-5" />
              </div>
            </div>

            {/* In-Card Sparkline */}
            <div className="h-10 mt-4 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={kpi.sparkData} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                  <defs>
                    <linearGradient id={kpi.gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={kpi.color} stopOpacity={0.25}/>
                      <stop offset="95%" stopColor={kpi.color} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke={kpi.color} 
                    fill={`url(#${kpi.gradientId})`} 
                    strokeWidth={1.8} 
                    dot={false} 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>

      {/* 3. Main Analytical Charts (Engagement + Style Distribution) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Daily Engagement Area Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Daily Cohort Engagement</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Average engagement state index values over the last 30 days.</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyEngagementData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="engagementColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1E293B' : '#F1F5F9'} />
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#0B0F19' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#1E293B' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '11px',
                    color: theme === 'dark' ? '#F8FAFC' : '#0F172A'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="score" 
                  name="Engagement State" 
                  stroke="#6366F1" 
                  fillOpacity={1} 
                  fill="url(#engagementColor)" 
                  strokeWidth={2} 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Learning Style Pie Chart */}
        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Learning Style Mix</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Classification model cohort distribution statistics.</p>
          </div>

          <div className="h-44 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={learningStyleDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {learningStyleDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#0B0F19' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#1E293B' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '11px'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Custom Pie Legend */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {learningStyleDistribution.map((style) => (
              <div key={style.name} className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-900/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800/40">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: style.color }} />
                <div className="flex flex-col text-left">
                  <span className="font-bold text-slate-700 dark:text-slate-300">{style.value}</span>
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider">{style.name.split(' ')[0]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 4. Bottom Data Grid: Recent Active Sessions */}
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/60 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Live Cognitive Profiles</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Real-time student interaction sessions and active classification parameters.</p>
          </div>
          <Link 
            to="/lesson" 
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100/30 text-xs font-bold text-indigo-600 dark:text-cyan-400 hover:opacity-90 transition-all"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Launch Lesson Demo</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-900/30 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/40">
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Session Duration</th>
                <th className="px-6 py-4">Content Channel</th>
                <th className="px-6 py-4">Classified Style</th>
                <th className="px-6 py-4">Risk Status</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 font-medium">
              {recentSessions.map((session) => (
                <tr 
                  key={session.id} 
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-900/25 transition-colors group"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="h-8.5 w-8.5 rounded-lg bg-gradient-to-tr from-[#6366F1]/10 to-[#22D3EE]/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center font-bold text-xs border border-indigo-500/10">
                        {session.name.split(' ').map(n=>n[0]).join('')}
                      </div>
                      <span className="text-slate-800 dark:text-slate-200">{session.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                    {session.duration}
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                    {session.contentType}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${session.styleBadgeColor}`}>
                      {session.style}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${session.riskBadgeColor}`}>
                      {session.riskLevel}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      to={`/student/${session.studentId}`}
                      className="inline-flex items-center justify-center p-2 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-400 hover:text-indigo-600 dark:hover:text-cyan-400 border border-slate-200/40 dark:border-slate-800/60 transition-all group-hover:-translate-x-1"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
