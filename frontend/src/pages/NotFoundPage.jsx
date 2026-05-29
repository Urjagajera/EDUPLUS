import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  const { theme } = useTheme();

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
      <div className="p-4 rounded-full bg-indigo-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-indigo-500 dark:text-cyan-400">
        <Compass className="h-16 w-16 animate-spin-slow" />
      </div>
      <div className="space-y-2">
        <h1 className="text-6xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 to-cyan-400 bg-clip-text text-transparent">
          404
        </h1>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
          Course Lost in Space
        </h2>
        <p className="text-slate-500 dark:text-slate-400 max-w-md">
          The module or learning route you are searching for does not exist or has been shifted in the curriculum schema.
        </p>
      </div>

      <div className="px-4 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm shadow-sm">
        Theme Status: <span className="font-semibold text-indigo-500 dark:text-cyan-400 capitalize">{theme} Mode</span>
      </div>

      <Link
        to="/"
        className="inline-flex items-center px-6 py-3 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-cyan-500 dark:hover:bg-cyan-600 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}
