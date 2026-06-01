import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useLearningProfile } from '../context/LearningProfileContext';
import { useDashboardData } from '../hooks/useDashboardData';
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
  TrendingUp, 
  TrendingDown, 
  Users, 
  Clock, 
  Percent, 
  AlertTriangle,
  ChevronRight,
  BookOpen,
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';

// Utility helper to format timestamps to standard chart labels (e.g. Jun 01)
const formatDate = (dateStr) => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: '2-digit' });
  } catch (e) {
    return dateStr;
  }
};

// Sub-component: Section Loader Skeleton
function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-5 rounded-2xl h-36 flex flex-col justify-between animate-pulse">
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded-md" />
          <div className="h-7 w-28 bg-slate-200 dark:bg-slate-800 rounded-md" />
        </div>
        <div className="h-10 w-10 bg-slate-100 dark:bg-slate-800/80 rounded-xl" />
      </div>
      <div className="h-8 bg-slate-100 dark:bg-slate-800/80 rounded-xl w-full mt-4" />
    </div>
  );
}

function SkeletonChart({ height = 'h-96' }) {
  return (
    <div className={`bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl ${height} flex flex-col justify-between animate-pulse`}>
      <div className="space-y-2">
        <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded-md" />
        <div className="h-3 w-64 bg-slate-200 dark:bg-slate-800 rounded-md" />
      </div>
      <div className="h-48 bg-slate-100 dark:bg-slate-850 rounded-xl w-full mt-6" />
    </div>
  );
}

// Sub-component: Inline Section Error Card
function ErrorCard({ title, error, onRetry, height = 'h-full' }) {
  return (
    <div className={`bg-white dark:bg-[#0B0F19] border border-red-200/60 dark:border-red-950/40 p-6 rounded-2xl shadow-sm text-center flex flex-col items-center justify-center space-y-4 ${height}`}>
      <div className="p-3 rounded-full bg-red-50 dark:bg-red-950/30 text-red-500">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h4 className="text-sm font-black text-slate-800 dark:text-white">{title}</h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">{error}</p>
      </div>
      <button 
        onClick={onRetry}
        className="px-4 py-2 rounded-xl bg-indigo-500 text-white font-extrabold text-xs shadow-md shadow-indigo-500/20 hover:bg-indigo-600 transition-all active:scale-95"
      >
        Retry Query
      </button>
    </div>
  );
}

export default function DashboardPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { profile } = useLearningProfile();

  const {
    kpis,
    engagement,
    distribution,
    sessions,
    retryKPIs,
    retryEngagement,
    retryDistribution,
    retrySessions
  } = useDashboardData(user?.id);

  // Colors & Labels mapping for style distribution pie charts
  const styleColors = {
    'visual_spatial': '#6366F1',
    'textual_analytical': '#22D3EE',
    'high_velocity': '#EF4444',
    'mixed': '#10B981',
    'unclassified': '#64748B'
  };

  const styleLabels = {
    'visual_spatial': 'Visual Spatial',
    'textual_analytical': 'Textual Analytical',
    'high_velocity': 'High Velocity',
    'mixed': 'Mixed Style',
    'unclassified': 'Unclassified'
  };

  const mappedDistribution = React.useMemo(() => {
    if (!distribution.data) return [];
    return distribution.data.map(item => ({
      name: styleLabels[item.style] || item.style,
      value: item.count,
      color: styleColors[item.style] || '#64748B'
    }));
  }, [distribution.data]);

  const mappedKPIs = React.useMemo(() => {
    if (!kpis.data) return [];

    const sparklines = kpis.data.sparklines;

    return [
      {
        id: 'active-students',
        label: 'Active Students Today',
        value: kpis.data.active_students_today.toLocaleString(),
        delta: '+4.2%',
        isPositive: true,
        sparkData: sparklines.active_students.map(v => ({ value: v })),
        color: '#6366F1',
        gradientId: 'studentsGrad',
        icon: Users,
        iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500'
      },
      {
        id: 'avg-duration',
        label: 'Avg Session Duration',
        value: `${(kpis.data.avg_session_duration_s / 60).toFixed(1)}m`,
        delta: '+8.1%',
        isPositive: true,
        sparkData: sparklines.session_duration.map(v => ({ value: v / 60 })),
        color: '#22D3EE',
        gradientId: 'durationGrad',
        icon: Clock,
        iconBg: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-500'
      },
      {
        id: 'quiz-rate',
        label: 'Quiz Completion Rate',
        value: `${(kpis.data.quiz_completion_rate * 100).toFixed(1)}%`,
        delta: '+2.5%',
        isPositive: true,
        sparkData: sparklines.quiz_completion.map(v => ({ value: v * 100 })),
        color: '#10B981',
        gradientId: 'quizGrad',
        icon: Percent,
        iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500'
      },
      {
        id: 'at-risk',
        label: 'At-Risk Students',
        value: kpis.data.at_risk_count.toString(),
        delta: '-12.4%',
        isPositive: true, // Decreasing at-risk count is positive!
        sparkData: sparklines.at_risk.map(v => ({ value: v })),
        color: '#EF4444',
        gradientId: 'riskGrad',
        icon: AlertTriangle,
        iconBg: 'bg-red-50 dark:bg-red-950/40 text-red-500'
      }
    ];
  }, [kpis.data]);

  const mappedEngagement = React.useMemo(() => {
    if (!engagement.data) return [];
    return engagement.data.map(item => ({
      date: formatDate(item.date),
      score: item.engagement_score
    }));
  }, [engagement.data]);

  return (
    <div className="space-y-8 animate-fade-in text-left">
      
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
      {kpis.isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(idx => <SkeletonCard key={idx} />)}
        </div>
      ) : kpis.error ? (
        <ErrorCard title="Failed to Load Cohort KPIs" error={kpis.error} onRetry={retryKPIs} height="h-36" />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {mappedKPIs.map((kpi) => (
            <div 
              key={kpi.id} 
              className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 relative overflow-hidden"
            >
              {/* Card Info Header */}
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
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
      )}

      {/* 3. Main Analytical Charts (Engagement + Style Distribution) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Daily Engagement Area Chart */}
        {engagement.isLoading ? (
          <div className="lg:col-span-2">
            <SkeletonChart />
          </div>
        ) : engagement.error ? (
          <div className="lg:col-span-2">
            <ErrorCard title="Failed to Load Engagement Timeline" error={engagement.error} onRetry={retryEngagement} height="h-96" />
          </div>
        ) : (
          <div className="lg:col-span-2 bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm space-y-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Daily Cohort Engagement</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Average engagement state index values over the last 30 days.</p>
            </div>
            <div className="h-72 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mappedEngagement} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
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
                    name="Engagement Score" 
                    stroke="#6366F1" 
                    fillOpacity={1} 
                    fill="url(#engagementColor)" 
                    strokeWidth={2} 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Learning Style Pie Chart */}
        {distribution.isLoading ? (
          <SkeletonChart height="h-96" />
        ) : distribution.error ? (
          <ErrorCard title="Failed to Load Style Mix" error={distribution.error} onRetry={retryDistribution} height="h-96" />
        ) : (
          <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col justify-between min-h-[384px]">
            <div>
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Learning Style Mix</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Classification model cohort distribution statistics.</p>
            </div>

            <div className="h-44 w-full relative flex items-center justify-center mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mappedDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={72}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {mappedDistribution.map((entry, index) => (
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
            <div className="grid grid-cols-2 gap-2 text-xs mt-6">
              {mappedDistribution.map((style) => (
                <div key={style.name} className="flex items-center space-x-2 bg-slate-50/50 dark:bg-slate-900/30 p-2 rounded-xl border border-slate-100 dark:border-slate-850">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: style.color }} />
                  <div className="flex flex-col text-left">
                    <span className="font-bold text-slate-800 dark:text-slate-350">{style.value} students</span>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">{style.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* 4. Bottom Data Grid: Recent Active Sessions */}
      {sessions.isLoading ? (
        <SkeletonChart height="h-72" />
      ) : sessions.error ? (
        <ErrorCard title="Failed to Load Recent Sessions" error={sessions.error} onRetry={() => retrySessions(1, 5)} height="h-72" />
      ) : (
        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/60 flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Your Cognitive Sessions</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Real-time student interaction sessions and active classification parameters.</p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                Total Sessions: {sessions.data?.total || 0}
              </span>
              <Link 
                to="/lesson" 
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100/30 text-xs font-bold text-indigo-600 dark:text-cyan-400 hover:opacity-90 transition-all"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Launch Lesson Demo</span>
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            {(!sessions.data?.items || sessions.data.items.length === 0) ? (
              <div className="p-8 text-center text-xs text-slate-450">
                No active learning sessions found. Launch the lesson demo above to populate telemetry logs!
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-900/30 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/40">
                    <th className="px-6 py-4">Student</th>
                    <th className="px-6 py-4">Session Duration</th>
                    <th className="px-6 py-4">Content Channel</th>
                    <th className="px-6 py-4">Device Channels</th>
                    <th className="px-6 py-4">Active Learning Style</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 font-medium">
                  {sessions.data.items.map((session) => (
                    <tr 
                      key={session.id} 
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-900/25 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="h-8.5 w-8.5 rounded-lg bg-gradient-to-tr from-[#6366F1]/10 to-[#22D3EE]/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center font-bold text-xs border border-indigo-500/10">
                            {user?.full_name?.split(' ').map(n=>n[0]).join('') || 'U'}
                          </div>
                          <span className="text-slate-800 dark:text-slate-200">{user?.full_name || 'Student User'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                        {session.duration_seconds 
                          ? `${(session.duration_seconds / 60).toFixed(1)}m` 
                          : <span className="text-emerald-500 flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />Active</span>
                        }
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-slate-500 dark:text-slate-400 uppercase text-[10px] font-extrabold tracking-wider bg-slate-100 dark:bg-slate-900/40 px-2 py-0.5 rounded-md">
                          {session.content_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                        {session.device_type}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          profile?.classified_style === 'visual_spatial' ? 'bg-indigo-50/50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/40' :
                          profile?.classified_style === 'textual_analytical' ? 'bg-cyan-50/50 border-cyan-200 text-cyan-600 dark:bg-cyan-950/20 dark:text-cyan-400 dark:border-cyan-900/40' :
                          profile?.classified_style === 'high_velocity' ? 'bg-red-50/50 border-red-200 text-red-600 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/40' :
                          profile?.classified_style === 'mixed' ? 'bg-emerald-50/50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40' :
                          'bg-slate-50/50 border-slate-200 text-slate-550 dark:bg-slate-900/20 dark:text-slate-400 dark:border-slate-800/40'
                        }`}>
                          {profile?.classified_style ? styleLabels[profile.classified_style] : 'Unclassified'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          to={`/student/${user?.id}`}
                          className="inline-flex items-center justify-center p-2 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-400 hover:text-indigo-600 dark:hover:text-cyan-400 border border-slate-200/40 dark:border-slate-800/60 transition-all group-hover:-translate-x-1"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
