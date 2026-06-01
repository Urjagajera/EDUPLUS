/**
 * StudentProfilePage.jsx
 * 
 * Deep diagnostic profile for students and admins.
 * Fetches real telemetry databases, implements dynamic SVG arcs, and integrates reclassification triggers.
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useLearningProfile } from '../context/LearningProfileContext';
import apiClient from '../utils/apiClient';
import { 
  LineChart, 
  Line,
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
  Brain,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle
} from 'lucide-react';

const styleColors = {
  'visual_spatial': 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/60',
  'textual_analytical': 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-400 dark:border-cyan-900/60',
  'high_velocity': 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/60',
  'mixed': 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60',
  'unclassified': 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800'
};

const styleLabels = {
  'visual_spatial': 'Visual Spatial',
  'textual_analytical': 'Textual Analytical',
  'high_velocity': 'High Velocity',
  'mixed': 'Mixed Style',
  'unclassified': 'Unclassified'
};

const styleIndicatorColors = {
  'visual_spatial': 'text-indigo-500',
  'textual_analytical': 'text-cyan-500',
  'high_velocity': 'text-red-500',
  'mixed': 'text-emerald-500',
  'unclassified': 'text-slate-500'
};

export default function StudentProfilePage() {
  const { id } = useParams();
  const { theme } = useTheme();
  const { user: currentUser } = useAuth();
  const { requestReclassification, profile: myProfile, fetchProfile } = useLearningProfile();

  // Component local states
  const [profileUser, setProfileUser] = useState(null);
  const [learningProfile, setLearningProfile] = useState(null);
  const [sessions, setSessions] = useState({ items: [], total: 0, page: 1, pageSize: 4 });
  const [timeline, setTimeline] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Debounced reclassification timer tracking
  const [isReclassifying, setIsReclassifying] = useState(false);
  const [debounceCountdown, setDebounceCountdown] = useState(0);
  const countdownTimer = useRef(null);

  // SVG Radial Animation states
  const [animatedConfidence, setAnimatedConfidence] = useState(0);

  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  // Load all user profile parameters
  const loadProfileData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const targetId = id || currentUser?.id;
      if (!targetId) return;

      console.log(`[StudentProfilePage] Resolving profile data for user=${targetId}...`);

      // 1. Fetch user identity details
      let identityRes;
      if (targetId === currentUser?.id) {
        identityRes = await apiClient.get('/api/v1/auth/me');
      } else {
        identityRes = await apiClient.get(`/api/v1/auth/user/${targetId}`);
      }
      setProfileUser(identityRes.data);

      // 2. Fetch active classified style profile
      try {
        const mlRes = await apiClient.get(`/api/v1/ml/profile/${targetId}`);
        setLearningProfile(mlRes.data);
      } catch (err) {
        if (err.response && err.response.status === 404) {
          // Unclassified learning profile
          setLearningProfile({
            classified_style: 'unclassified',
            confidence_score: 0.0,
            last_classified_at: null,
            feature_vector: {},
            total_sessions: 0
          });
        } else {
          throw err;
        }
      }

      // 3. Fetch engagement timelines (90 days)
      const engagementRes = await apiClient.get(`/api/v1/analytics/engagement?user_id=${targetId}&days=90`);
      setTimeline(engagementRes.data);

      // 4. Fetch first page of sessions history
      const sessionsRes = await apiClient.get(`/api/v1/sessions/user/${targetId}?page=1&page_size=4`);
      setSessions({
        items: sessionsRes.data.items,
        total: sessionsRes.data.total,
        page: 1,
        pageSize: 4
      });

    } catch (err) {
      console.error('[StudentProfilePage] Error fetching user data:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to fetch student profile.');
    } finally {
      setIsLoading(false);
    }
  }, [id, currentUser]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  // Session history pagination change
  const handlePageChange = async (newPage) => {
    const targetId = id || currentUser?.id;
    if (!targetId) return;
    try {
      const res = await apiClient.get(`/api/v1/sessions/user/${targetId}?page=${newPage}&page_size=${sessions.pageSize}`);
      setSessions(prev => ({
        ...prev,
        items: res.data.items,
        page: newPage
      }));
    } catch (err) {
      console.error('[StudentProfilePage] Pagination fetch failed:', err);
    }
  };

  // Radial confidence animation loop using requestAnimationFrame
  useEffect(() => {
    if (isLoading || !learningProfile) return;

    const targetScore = Math.round((learningProfile.confidence_score || 0) * 100);
    let startTimestamp = null;
    const animationDuration = 800; // ms

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / animationDuration, 1);
      
      setAnimatedConfidence(Math.floor(progress * targetScore));

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  }, [isLoading, learningProfile]);

  // "Reclassify Now" action
  const handleReclassify = async () => {
    if (isReclassifying || debounceCountdown > 0) return;
    setIsReclassifying(true);
    try {
      const result = await requestReclassification();
      if (result?.debounced) {
        setDebounceCountdown(result.waitSeconds);
        startCountdown(result.waitSeconds);
      } else {
        // Successful classification
        setLearningProfile(result);
        if (currentUser?.id) {
          fetchProfile(currentUser.id); // sync global layout config contexts
        }
        setDebounceCountdown(30);
        startCountdown(30);
      }
    } catch (err) {
      console.error('[StudentProfilePage] Manual reclassify failed:', err);
    } finally {
      setIsReclassifying(false);
    }
  };

  const startCountdown = (secs) => {
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    let currentSecs = secs;
    countdownTimer.current = setInterval(() => {
      currentSecs -= 1;
      setDebounceCountdown(currentSecs);
      if (currentSecs <= 0) {
        clearInterval(countdownTimer.current);
      }
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (countdownTimer.current) clearInterval(countdownTimer.current);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
        <Loader2 className="h-10 w-10 text-indigo-500 animate-spin" />
        <span className="text-xs font-bold mt-4 tracking-wider uppercase">Loading Learning Profile Data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-[#0B0F19] border border-red-250 p-8 rounded-2xl text-center max-w-lg mx-auto my-12 space-y-4">
        <div className="p-3 rounded-full bg-red-50 dark:bg-red-950/20 text-red-500 w-fit mx-auto">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-black text-slate-800 dark:text-white">Profile Loading Failure</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{error}</p>
        <button 
          onClick={loadProfileData}
          className="px-4 py-2 bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/25 hover:bg-indigo-600 transition-all"
        >
          Retry Database Connection
        </button>
      </div>
    );
  }

  const confidenceScorePercentage = Math.round((learningProfile?.confidence_score || 0) * 100);
  const strokeDashoffset = circumference - (animatedConfidence / 100) * circumference;

  // Determine arc color
  const arcColorClass = 
    confidenceScorePercentage >= 75 ? 'text-emerald-500' :
    confidenceScorePercentage >= 50 ? 'text-amber-500' :
    'text-red-500';

  const totalPages = Math.ceil(sessions.total / sessions.pageSize) || 1;

  // Feature vector clean keys to render
  const rawFeatures = learningProfile?.feature_vector || {};

  return (
    <div className="space-y-8 animate-fade-in text-left">
      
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
          Student Session ID: <span className="font-semibold">{profileUser?.id}</span>
        </span>
      </div>

      {/* 2. Student Identity Header Banner */}
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6 text-center md:text-left">
          {/* Avatar block with dynamic gradients */}
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-[#6366F1] to-[#22D3EE] flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-indigo-500/10">
            {profileUser?.full_name?.split(' ').map(n=>n[0]).join('') || 'U'}
          </div>
          
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
                {profileUser?.full_name}
              </h2>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${styleColors[learningProfile?.classified_style || 'unclassified']}`}>
                {styleLabels[learningProfile?.classified_style || 'unclassified']}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-y-1 gap-x-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center justify-center sm:justify-start gap-1.5">
                <Mail className="h-4 w-4 text-slate-450" />
                {profileUser?.email}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span className="flex items-center justify-center sm:justify-start gap-1.5 uppercase font-bold text-[10px] tracking-wider">
                <GraduationCap className="h-4 w-4 text-slate-450" />
                {profileUser?.role}
              </span>
            </div>
          </div>
        </div>

        {/* Sync indicators */}
        <div className="flex flex-col items-center md:items-end text-center md:text-right space-y-1 bg-slate-50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800/40 px-4 py-3 rounded-xl">
          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Classification Timestamp</span>
          <span className="text-xs font-bold text-slate-850 dark:text-slate-350">
            {learningProfile?.last_classified_at 
              ? new Date(learningProfile.last_classified_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
              : 'Never Classified'
            }
          </span>
        </div>
      </div>

      {/* 3. Deep Learning Style Metrics (Radial Progress & Feature Vector) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Radial Confidence score Card */}
        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col justify-between items-center text-center min-h-[320px]">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Classification Confidence</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Model assurance index based on behavioral queues.</p>
          </div>

          <div className="h-32 w-32 relative flex items-center justify-center my-6">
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
                className={`transition-all duration-300 ${arcColorClass}`}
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
              <span className="text-2xl font-black tracking-tight">{animatedConfidence}%</span>
              <span className="text-[8px] uppercase font-bold text-slate-450 dark:text-slate-500 tracking-wider">Confidence</span>
            </div>
          </div>

          {/* Debounced Reclassification Button */}
          <button
            onClick={handleReclassify}
            disabled={isReclassifying || debounceCountdown > 0}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-900/65 dark:disabled:text-slate-600 text-white font-extrabold text-xs shadow-md shadow-indigo-500/10 hover:shadow-indigo-500/20 active:scale-95 transition-all"
          >
            {isReclassifying ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : debounceCountdown > 0 ? (
              <span>Locked ({debounceCountdown}s)</span>
            ) : (
              <>
                <Brain className="h-3.5 w-3.5" />
                <span>Reclassify Now</span>
              </>
            )}
          </button>
        </div>

        {/* Feature Vector parameters */}
        <div className="lg:col-span-2 bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Behavioral Feature Snapshot</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Active weights fed directly into standard learning styles categorizer.</p>
          </div>

          {Object.keys(rawFeatures).length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-450 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl my-4">
              Feature vector is currently unpopulated. Complete at least 3 dynamic lessons to trigger model vectors extraction!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-5">
              {Object.entries(rawFeatures).map(([key, val]) => (
                <div 
                  key={key} 
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50/50 dark:bg-slate-900/35 border border-slate-100 dark:border-slate-800/50 text-xs"
                >
                  <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[9px]">
                    {key.replace(/_/g, ' ')}
                  </span>
                  <span className="font-black text-slate-800 dark:text-white">
                    {typeof val === 'number' && val < 1 && val > 0 ? `${Math.round(val * 100)}%` : val}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center space-x-2 text-[10px] text-slate-450 dark:text-slate-500 font-semibold leading-none">
            <Database className="h-4 w-4" />
            <span>Raw vector inputs feed visual classifier networks on batch updates.</span>
          </div>
        </div>

      </div>

      {/* 4. Secondary Analytical Charts (Engagement Timeline) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Engagement timeline */}
        <div className="lg:col-span-3 bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Chronological Telemetry Index Curve</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Weighted student engagement state tracker history over the last 90 days.</p>
          </div>
          <div className="h-64 w-full">
            {timeline.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-450">
                No telemetry engagement curves generated yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeline.map(item => ({ date: formatDate(item.date), score: item.engagement_score }))} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1E293B' : '#F1F5F9'} />
                  <XAxis dataKey="date" stroke="#94A3B8" fontSize={9} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} />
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
                    dataKey="score" 
                    name="Engagement Score" 
                    stroke="#6366F1" 
                    strokeWidth={2.5} 
                    dot={{ r: 3, strokeWidth: 1.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* 5. Detailed Paginated Session Logs Table */}
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/60 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Historical Telemetry Mapping</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Granular session parameters captured dynamically by background TelemetrySDK logs.</p>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              disabled={sessions.page === 1}
              onClick={() => handlePageChange(sessions.page - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-450 dark:text-slate-500 font-bold">
              Page {sessions.page} of {totalPages}
            </span>
            <button 
              disabled={sessions.page === totalPages}
              onClick={() => handlePageChange(sessions.page + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {sessions.items.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-450">
              No sessions history recorded yet. Complete at least one learning lesson to start telemetry mapping.
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-900/30 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/40">
                  <th className="px-6 py-4">Session Date</th>
                  <th className="px-6 py-4">Session Duration</th>
                  <th className="px-6 py-4">Content Type</th>
                  <th className="px-6 py-4">Device channels</th>
                  <th className="px-6 py-4">Page Target URL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 font-medium">
                {sessions.items.map((item) => (
                  <tr 
                    key={item.id} 
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/25 transition-colors"
                  >
                    <td className="px-6 py-4 text-slate-800 dark:text-slate-200 font-bold">
                      {new Date(item.started_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                      {item.duration_seconds 
                        ? `${(item.duration_seconds / 60).toFixed(1)}m` 
                        : <span className="text-emerald-500 flex items-center gap-1 font-bold"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />Active</span>
                      }
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-extrabold tracking-wider">
                      {item.content_type}
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                      {item.device_type}
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400 font-normal">
                      {item.page_url}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}
