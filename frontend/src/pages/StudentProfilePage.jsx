import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { studentsRegistry, defaultStudent } from '../utils/mockData';
import { 
  LineChart, 
  Line,
  BarChart,
  Bar,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { 
  ArrowLeft, 
  Mail, 
  GraduationCap, 
  Calendar, 
  CheckCircle,
  Database,
  TrendingUp,
  Brain,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export default function StudentProfilePage() {
  const { id } = useParams();
  const { theme } = useTheme();
  
  // Fetch specific student from mock registry or fallback to Jane Doe
  const student = studentsRegistry[id] || defaultStudent;
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3; // Kept compact for elegant scrolling

  // Style category color mapper
  const getStyleColors = (styleColor) => {
    switch (styleColor) {
      case 'indigo':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/60';
      case 'emerald':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60';
      case 'red':
        return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/60';
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/60';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800';
    }
  };

  const getStyleIndicator = (styleColor) => {
    switch (styleColor) {
      case 'indigo': return 'text-indigo-500';
      case 'emerald': return 'text-emerald-500';
      case 'red': return 'text-red-500';
      case 'amber': return 'text-amber-500';
      default: return 'text-slate-500';
    }
  };

  // Pagination bounds
  const totalPages = Math.ceil(student.history.length / itemsPerPage);
  const paginatedHistory = student.history.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Radial Progress Circle config
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (student.confidenceScore / 100) * circumference;

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* 1. Header Navigation & Back Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <Link 
          to="/" 
          className="flex items-center space-x-2 text-xs font-bold text-slate-450 hover:text-indigo-650 dark:text-slate-500 dark:hover:text-cyan-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Dashboard</span>
        </Link>
        <span className="text-xs text-slate-400 dark:text-slate-500">
          Last Synchronized: <span className="font-semibold">{student.lastActive}</span>
        </span>
      </div>

      {/* 2. Student Core Identity Info Banner */}
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6 text-center md:text-left">
          {/* Avatar block with dynamic gradients */}
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-[#6366F1] to-[#22D3EE] flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-indigo-500/10">
            {student.name.split(' ').map(n=>n[0]).join('')}
          </div>
          
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
                {student.name}
              </h2>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStyleColors(student.styleColor)}`}>
                {student.style}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-y-1 gap-x-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center justify-center sm:justify-start gap-1.5">
                <Mail className="h-4 w-4 text-slate-450" />
                {student.email}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span className="flex items-center justify-center sm:justify-start gap-1.5">
                <GraduationCap className="h-4 w-4 text-slate-450" />
                {student.role}
              </span>
            </div>
          </div>
        </div>

        {/* Sync indicators */}
        <div className="flex flex-col items-center md:items-end text-center md:text-right space-y-1 bg-slate-50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800/40 px-4 py-3 rounded-xl">
          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Classification Timestamp</span>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-350">
            {new Date(student.lastClassifiedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        </div>
      </div>

      {/* 3. Deep Learning Style Metrics (Radial Progress & Feature Vector) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Radial Confidence score Card */}
        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col justify-between items-center text-center">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Classification Confidence</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Model assurance index based on behavioral queues.</p>
          </div>

          <div className="h-32 w-32 relative flex items-center justify-center my-6">
            {/* SVG circle */}
            <svg className="h-32 w-32 transform -rotate-90">
              <circle
                className="text-slate-100 dark:text-slate-800/60"
                strokeWidth="8"
                stroke="currentColor"
                fill="transparent"
                r={radius}
                cx="64"
                cy="64"
              />
              <circle
                className={`transition-all duration-500 ${getStyleIndicator(student.styleColor)}`}
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
                r={radius}
                cx="64"
                cy="64"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-2xl font-black tracking-tight">{student.confidenceScore}%</span>
              <span className="text-[8px] uppercase font-bold text-slate-400 tracking-wider">Confidence</span>
            </div>
          </div>

          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Brain className="h-4 w-4 text-indigo-500" />
            Adaptive classification stable
          </span>
        </div>

        {/* Feature Vector parameters */}
        <div className="lg:col-span-2 bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Behavioral Feature Snapshot</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Active weights fed directly into standard learning styles categorizer.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-5">
            {Object.entries(student.featureVector).map(([key, val]) => (
              <div 
                key={key} 
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50/50 dark:bg-slate-900/35 border border-slate-100 dark:border-slate-800/50 text-xs"
              >
                <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[9px]">
                  {key.replace(/_/g, ' ')}
                </span>
                <span className="font-black text-slate-800 dark:text-white">
                  {typeof val === 'number' && val < 1 ? `${Math.round(val * 100)}%` : val}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center space-x-2 text-[10px] text-slate-450 dark:text-slate-500 font-semibold leading-none">
            <Database className="h-4 w-4" />
            <span>Raw vector inputs feed visual classifier networks on batch updates.</span>
          </div>
        </div>

      </div>

      {/* 4. Secondary Analytical Charts (Timeline & Speed) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        
        {/* Engagement timeline */}
        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Session Engagement History</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Chronological student interaction levels across previous session periods.</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={student.timelineData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1E293B' : '#F1F5F9'} />
                <XAxis dataKey="session" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#0B0F19' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#1E293B' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '11px'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="engagement" 
                  name="Engagement State" 
                  stroke="#6366F1" 
                  strokeWidth={2.5} 
                  dot={{ r: 4, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Answer speed timeline */}
        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Topic Diagnostic Times</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Average millisecond time-to-answer responses sorted by topic channel.</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={student.quizPerformance} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1E293B' : '#F1F5F9'} />
                <XAxis dataKey="topic" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#0B0F19' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#1E293B' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '11px'
                  }} 
                />
                <Bar 
                  dataKey="time" 
                  name="Latency (ms)" 
                  fill="#22D3EE" 
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* 5. Detailed Paginated Session Logs Table */}
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/60 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Historical Log Mapping</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Granular metrics captured by background TelemetrySDK sessions.</p>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-450 dark:text-slate-500 font-bold">
              Page {currentPage} of {totalPages}
            </span>
            <button 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => prev + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-900/30 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/40">
                <th className="px-6 py-4">Session Date</th>
                <th className="px-6 py-4">Total Time</th>
                <th className="px-6 py-4">Content Type</th>
                <th className="px-6 py-4">Events Captured</th>
                <th className="px-6 py-4">Scroll Depth %</th>
                <th className="px-6 py-4">Quiz Metrics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 font-medium">
              {paginatedHistory.map((item, idx) => (
                <tr 
                  key={idx} 
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-900/25 transition-colors"
                >
                  <td className="px-6 py-4 text-slate-800 dark:text-slate-200 font-bold">
                    {item.date}
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                    {item.duration}
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                    {item.type}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs bg-indigo-50 text-indigo-650 border border-indigo-100/30 dark:bg-indigo-950/20 dark:text-cyan-400 dark:border-indigo-900/30">
                      {item.events} events
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-350">
                    {item.scroll}
                  </td>
                  <td className="px-6 py-4 text-slate-800 dark:text-white font-bold">
                    {item.score}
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
