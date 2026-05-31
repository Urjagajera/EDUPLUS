/**
 * mockData.js
 * 
 * High-fidelity, deterministic mock datasets for the EDUPLUS executive analytics dashboards.
 * Using hardcoded structures to prevent hydration inconsistencies or flicker.
 */

// 1. KPI sparklines (Last 7 days of daily trends)
export const activeStudentsSparkline = [
  { day: 'Mon', value: 1180 },
  { day: 'Tue', value: 1210 },
  { day: 'Wed', value: 1195 },
  { day: 'Thu', value: 1225 },
  { day: 'Fri', value: 1240 },
  { day: 'Sat', value: 1232 },
  { day: 'Sun', value: 1248 }
];

export const sessionDurationSparkline = [
  { day: 'Mon', value: 18.2 },
  { day: 'Tue', value: 19.5 },
  { day: 'Wed', value: 18.9 },
  { day: 'Thu', value: 20.4 },
  { day: 'Fri', value: 21.1 },
  { day: 'Sat', value: 19.8 },
  { day: 'Sun', value: 22.4 }
];

export const quizCompletionSparkline = [
  { day: 'Mon', value: 91.2 },
  { day: 'Tue', value: 92.5 },
  { day: 'Wed', value: 91.8 },
  { day: 'Thu', value: 93.4 },
  { day: 'Fri', value: 94.1 },
  { day: 'Sat', value: 93.2 },
  { day: 'Sun', value: 94.2 }
];

export const atRiskSparkline = [
  { day: 'Mon', value: 16 },
  { day: 'Tue', value: 14 },
  { day: 'Wed', value: 15 },
  { day: 'Thu', value: 12 },
  { day: 'Fri', value: 10 },
  { day: 'Sat', value: 9 },
  { day: 'Sun', value: 8 }
];

// 2. 30-Day Daily Engagement Score Timeline
export const dailyEngagementData = [
  { date: 'Day 1', score: 62 },
  { date: 'Day 2', score: 65 },
  { date: 'Day 3', score: 68 },
  { date: 'Day 4', score: 60 },
  { date: 'Day 5', score: 72 },
  { date: 'Day 6', score: 75 },
  { date: 'Day 7', score: 78 },
  { date: 'Day 8', score: 70 },
  { date: 'Day 9', score: 73 },
  { date: 'Day 10', score: 76 },
  { date: 'Day 11', score: 79 },
  { date: 'Day 12', score: 81 },
  { date: 'Day 13', score: 74 },
  { date: 'Day 14', score: 77 },
  { date: 'Day 15', score: 80 },
  { date: 'Day 16', score: 83 },
  { date: 'Day 17', score: 85 },
  { date: 'Day 18', score: 88 },
  { date: 'Day 19', score: 82 },
  { date: 'Day 20', score: 84 },
  { date: 'Day 21', score: 87 },
  { date: 'Day 22', score: 89 },
  { date: 'Day 23', score: 91 },
  { date: 'Day 24', score: 93 },
  { date: 'Day 25', score: 86 },
  { date: 'Day 26', score: 88 },
  { date: 'Day 27', score: 90 },
  { date: 'Day 28', score: 92 },
  { date: 'Day 29', score: 94 },
  { date: 'Day 30', score: 95 }
];

// 3. Learning Style Pie Distribution
export const learningStyleDistribution = [
  { name: 'Visual Spatial', value: 420, color: '#6366F1' },
  { name: 'Textual Analytical', value: 380, color: '#10B981' },
  { name: 'High Velocity', value: 260, color: '#EF4444' },
  { name: 'Mixed', value: 188, color: '#F59E0B' }
];

// 4. Recent Active Sessions Table Dataset
export const recentSessions = [
  {
    id: 's1',
    studentId: 'jane-doe',
    name: 'Jane Doe',
    duration: '24 min',
    contentType: 'Video Lecture',
    style: 'Visual Spatial',
    riskLevel: 'Low',
    riskBadgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-250 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60',
    styleBadgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-250 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/60'
  },
  {
    id: 's2',
    studentId: 'marcus-aurelius',
    name: 'Marcus Aurelius',
    duration: '15 min',
    contentType: 'Text Reading',
    style: 'Textual Analytical',
    riskLevel: 'Low',
    riskBadgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-250 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60',
    styleBadgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-250 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60'
  },
  {
    id: 's3',
    studentId: 'sara-connor',
    name: 'Sara Connor',
    duration: '8 min',
    contentType: 'Interactive Quiz',
    style: 'High Velocity',
    riskLevel: 'High',
    riskBadgeColor: 'bg-red-50 text-red-700 border-red-250 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/60',
    styleBadgeColor: 'bg-red-50 text-red-700 border-red-250 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/60'
  },
  {
    id: 's4',
    studentId: 'alan-turing',
    name: 'Alan Turing',
    duration: '35 min',
    contentType: 'Mixed Content',
    style: 'Mixed',
    riskLevel: 'Medium',
    riskBadgeColor: 'bg-amber-50 text-amber-700 border-amber-250 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/60',
    styleBadgeColor: 'bg-amber-50 text-amber-700 border-amber-250 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/60'
  },
  {
    id: 's5',
    studentId: 'richard-feynman',
    name: 'Richard Feynman',
    duration: '18 min',
    contentType: 'Video Lecture',
    style: 'Visual Spatial',
    riskLevel: 'Low',
    riskBadgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-250 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60',
    styleBadgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-250 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/60'
  }
];

// 5. Individual Student Profile Mock Data Pool
export const studentsRegistry = {
  'jane-doe': {
    id: 'jane-doe',
    name: 'Jane Doe',
    email: 'jane.doe@eduplus.com',
    role: 'Undergraduate Student',
    lastActive: '10 minutes ago',
    style: 'Visual Spatial',
    styleColor: 'indigo',
    confidenceScore: 89,
    lastClassifiedAt: '2026-05-30T10:14:00Z',
    featureVector: {
      avg_reading_speed_wpm: 245,
      avg_attention_span_s: 142,
      total_clicks: 182,
      scroll_velocity_pps: 12.4,
      quiz_completion_ratio: 0.94,
      idle_events_triggered: 3
    },
    timelineData: [
      { session: 'Sess 1', engagement: 65 },
      { session: 'Sess 2', engagement: 72 },
      { session: 'Sess 3', engagement: 70 },
      { session: 'Sess 4', engagement: 82 },
      { session: 'Sess 5', engagement: 85 },
      { session: 'Sess 6', engagement: 89 }
    ],
    quizPerformance: [
      { topic: 'Data Structs', time: 1400 },
      { topic: 'Algorithms', time: 1850 },
      { topic: 'Sys Admin', time: 1200 },
      { topic: 'Cloud Ops', time: 1100 },
      { topic: 'AI Pipelines', time: 1650 }
    ],
    history: [
      { date: 'May 30, 2026', duration: '24 min', type: 'Video Lecture', events: 142, scroll: '90%', score: '95%' },
      { date: 'May 28, 2026', duration: '32 min', type: 'Text Reading', events: 198, scroll: '100%', score: '88%' },
      { date: 'May 26, 2026', duration: '18 min', type: 'Mixed Content', events: 88, scroll: '80%', score: '100%' },
      { date: 'May 25, 2026', duration: '12 min', type: 'Video Lecture', events: 65, scroll: '60%', score: '90%' },
      { date: 'May 22, 2026', duration: '40 min', type: 'Interactive Quiz', events: 254, scroll: '100%', score: '92%' }
    ]
  },
  'marcus-aurelius': {
    id: 'marcus-aurelius',
    name: 'Marcus Aurelius',
    email: 'marcus.a@eduplus.com',
    role: 'Graduate Scholar',
    lastActive: '2 hours ago',
    style: 'Textual Analytical',
    styleColor: 'emerald',
    confidenceScore: 94,
    lastClassifiedAt: '2026-05-29T14:22:00Z',
    featureVector: {
      avg_reading_speed_wpm: 320,
      avg_attention_span_s: 210,
      total_clicks: 112,
      scroll_velocity_pps: 6.8,
      quiz_completion_ratio: 0.98,
      idle_events_triggered: 1
    },
    timelineData: [
      { session: 'Sess 1', engagement: 80 },
      { session: 'Sess 2', engagement: 85 },
      { session: 'Sess 3', engagement: 88 },
      { session: 'Sess 4', engagement: 90 },
      { session: 'Sess 5', engagement: 92 },
      { session: 'Sess 6', engagement: 94 }
    ],
    quizPerformance: [
      { topic: 'Philosophy', time: 2400 },
      { topic: 'Ethics', time: 1900 },
      { topic: 'Logic', time: 1500 },
      { topic: 'History', time: 1800 },
      { topic: 'Governance', time: 2100 }
    ],
    history: [
      { date: 'May 29, 2026', duration: '15 min', type: 'Text Reading', events: 96, scroll: '100%', score: '100%' },
      { date: 'May 27, 2026', duration: '28 min', type: 'Text Reading', events: 145, scroll: '100%', score: '94%' },
      { date: 'May 25, 2026', duration: '20 min', type: 'Mixed Content', events: 110, scroll: '90%', score: '96%' },
      { date: 'May 22, 2026', duration: '35 min', type: 'Text Reading', events: 210, scroll: '100%', score: '98%' }
    ]
  },
  'sara-connor': {
    id: 'sara-connor',
    name: 'Sara Connor',
    email: 'resister@eduplus.com',
    role: 'Specialized Student',
    lastActive: '5 hours ago',
    style: 'High Velocity',
    styleColor: 'red',
    confidenceScore: 78,
    lastClassifiedAt: '2026-05-28T08:44:00Z',
    featureVector: {
      avg_reading_speed_wpm: 180,
      avg_attention_span_s: 48,
      total_clicks: 345,
      scroll_velocity_pps: 28.5,
      quiz_completion_ratio: 0.60,
      idle_events_triggered: 8
    },
    timelineData: [
      { session: 'Sess 1', engagement: 42 },
      { session: 'Sess 2', engagement: 55 },
      { session: 'Sess 3', engagement: 61 },
      { session: 'Sess 4', engagement: 60 },
      { session: 'Sess 5', engagement: 72 },
      { session: 'Sess 6', engagement: 78 }
    ],
    quizPerformance: [
      { topic: 'Survival', time: 800 },
      { topic: 'Tactics', time: 750 },
      { topic: 'Robotics', time: 1400 },
      { topic: 'Sec Ops', time: 950 },
      { topic: 'Logistics', time: 1100 }
    ],
    history: [
      { date: 'May 28, 2026', duration: '8 min', type: 'Interactive Quiz', events: 188, scroll: '70%', score: '80%' },
      { date: 'May 25, 2026', duration: '14 min', type: 'Video Lecture', events: 242, scroll: '85%', score: '70%' },
      { date: 'May 20, 2026', duration: '6 min', type: 'Interactive Quiz', events: 110, scroll: '50%', score: '90%' }
    ]
  }
};
export const defaultStudent = studentsRegistry['jane-doe'];
