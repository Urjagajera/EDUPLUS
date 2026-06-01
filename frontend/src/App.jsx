import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentProfilePage from './pages/StudentProfilePage';
import AnalyticsPage from './pages/AnalyticsPage';
import LessonPage from './pages/LessonPage';
import SettingsPage from './pages/SettingsPage';
import NotFoundPage from './pages/NotFoundPage';
import LoginPage from './pages/LoginPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LearningProfileProvider } from './context/LearningProfileContext';
import { Loader2 } from 'lucide-react';

function AppRoutes() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show a beautiful, centered loading animation while retrieving previous session context
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-600 dark:text-slate-350 transition-colors duration-300">
        <Loader2 className="h-10 w-10 text-indigo-500 animate-spin" />
        <span className="text-xs font-bold mt-4 tracking-wider uppercase">Loading EDUPLUS...</span>
      </div>
    );
  }

  // Intercept unauthenticated visits and redirect directly to Login portal
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  // Allow authenticated users to browse the workspace layout
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="student/:id" element={<StudentProfilePage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="lesson" element={<LessonPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error("[EDUPLUS ErrorBoundary Caught Exception]:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const isDev = import.meta.env.MODE === 'development';
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900 transition-colors duration-300 text-slate-800 dark:text-slate-100 font-sans">
          <div className="max-w-md w-full text-center space-y-6 bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in duration-300">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-rose-100 dark:bg-rose-950/30 text-rose-500 dark:text-rose-400">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Something went wrong</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                An unexpected application error has occurred. Our engineers have been notified and are investigating.
              </p>
            </div>

            <button
              onClick={this.handleReload}
              className="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all"
            >
              Reload Page
            </button>

            {isDev && this.state.error && (
              <div className="mt-6 text-left bg-slate-900 text-rose-400 p-4 rounded-xl text-xs overflow-auto max-h-60 font-mono select-text border border-rose-950">
                <p className="font-bold border-b border-rose-950 pb-2 mb-2">Dev Stack Trace:</p>
                <p className="font-bold">{this.state.error.toString()}</p>
                {this.state.errorInfo && <pre className="mt-2 whitespace-pre">{this.state.errorInfo.componentStack}</pre>}
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <LearningProfileProvider>
            <AppRoutes />
          </LearningProfileProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
