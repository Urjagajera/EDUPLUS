import React from 'react';
import { useParams } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { User, Mail, GraduationCap, Calendar, ShieldCheck } from 'lucide-react';

export default function StudentProfilePage() {
  const { id } = useParams();
  const { theme } = useTheme();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">Student Profile</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Detailed student metrics and academic record mapping.</p>
        </div>
        <div className="mt-4 md:mt-0 px-4 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm shadow-sm">
          Theme Status: <span className="font-semibold text-indigo-500 dark:text-cyan-400 capitalize">{theme} Mode</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="h-24 w-24 rounded-full bg-gradient-to-tr from-[#6366F1] to-[#22D3EE] flex items-center justify-center text-white text-3xl font-bold shadow-md">
              JD
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-4">Jane Doe</h2>
            <p className="text-indigo-500 dark:text-cyan-400 font-medium text-sm">Undergraduate Student</p>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
            <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-400">
              <ShieldCheck className="h-5 w-5 text-indigo-500" />
              <span className="text-sm font-medium">ID: {id || 'N/A'}</span>
            </div>
            <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-400">
              <Mail className="h-5 w-5 text-indigo-500" />
              <span className="text-sm">jane.doe@eduplus.com</span>
            </div>
            <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-400">
              <GraduationCap className="h-5 w-5 text-indigo-500" />
              <span className="text-sm">Computer Science Major</span>
            </div>
            <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-400">
              <Calendar className="h-5 w-5 text-indigo-500" />
              <span className="text-sm">Joined August 2024</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Competency Profiling Matrix</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm font-semibold mb-1">
                <span>Algorithmic Thinking</span>
                <span className="text-indigo-500 dark:text-cyan-400">92%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-850 h-2.5 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full" style={{ width: '92%' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm font-semibold mb-1">
                <span>Quantitative Reasoning</span>
                <span className="text-indigo-500 dark:text-cyan-400">85%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-850 h-2.5 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full" style={{ width: '85%' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm font-semibold mb-1">
                <span>Systems Engineering</span>
                <span className="text-indigo-500 dark:text-cyan-400">78%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-850 h-2.5 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full" style={{ width: '78%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
