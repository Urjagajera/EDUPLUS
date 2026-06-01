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

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LearningProfileProvider>
          <AppRoutes />
        </LearningProfileProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
