import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTelemetry } from '../hooks/useTelemetry';
import apiClient from '../utils/apiClient';
import AdaptiveLessonRenderer from '../components/AdaptiveLessonRenderer';
import { 
  BookOpen
} from 'lucide-react';

export default function LessonPage() {
  const { user } = useAuth();
  const [sessionId, setSessionId] = useState(null);
  
  // Custom hook manages periodic flushes and tracks scroll depth / idle out-of-the-box
  const { sdk, trackEvent } = useTelemetry(sessionId);

  // 1. Setup Session Lifecycle triggers
  useEffect(() => {
    let activeSessionId = null;

    const initiateSession = async () => {
      try {
        console.log('[LessonPage] Registering learning session on backend...');
        const response = await apiClient.post('/api/v1/sessions/start', {
          user_id: user?.id || '00000000-0000-0000-0000-000000000000',
          page_url: window.location.pathname,
          content_type: 'mixed',
          device_type: 'desktop'
        });
        
        activeSessionId = response.data.id;
        setSessionId(activeSessionId);
        console.log(`[LessonPage] Active session confirmed: ${activeSessionId}`);
      } catch (error) {
        console.error('[LessonPage] Failed to trigger session start.', error);
      }
    };

    initiateSession();

    // Clean-up: End session on unmount
    return () => {
      if (activeSessionId) {
        console.log(`[LessonPage] Exiting page. Patching session closure: ${activeSessionId}`);
        apiClient.patch(`/api/v1/sessions/${activeSessionId}/end`)
          .then(() => console.log('[LessonPage] Session closed.'))
          .catch(err => console.error('[LessonPage] Failed to resolve session closure.', err));
      }
    };
  }, [user]);

  // Define complete composite adaptive lesson contents
  const lesson = {
    title: "Neural Classification & Adaptive UIs",
    blocks: [
      {
        id: "text-block-1",
        type: "text",
        content: "Deep cognitive learning networks categorize user comprehension patterns by measuring scroll behaviors and attention spikes. Adaptive engines coordinate feedback loops dynamically. Rather than static pathways, interactive platforms monitor ingestion feeds real-time. System states match individual student profiles. When reading blocks are presented, telemetry SDK timers capture speed variations silently. This ensures curriculum content adjusts accurately to visual spatial or high velocity analytical profiles.",
        words: 120
      },
      {
        id: "text-block-2",
        type: "text",
        content: "Behavioral analytics are collected utilizing throttled scroll listeners. When users switch browser tabs, visibility state triggers immediately flush buffered data. Idle periods represent periods of absence, triggering focus lost records automatically. During quiz completion routines, tracking blocks record cursor hesitation counts and answer shifts. These values build a dense weight vector which updates neural recommender classifiers. If velocity exceeds normal ranges, the model identifies high velocity patterns, reducing text length and embedding visual graphs.",
        words: 160
      },
      {
        id: "infographic-1",
        type: "image",
        content: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60"
      },
      {
        id: "media-video-1",
        type: "video",
        content: "3m 45s"
      },
      {
        id: "cohort-chart-1",
        type: "chart",
        content: ""
      },
      {
        id: "quiz-block-1",
        type: "quiz",
        content: "diagnostic-sprint6"
      }
    ]
  };

  const handleLessonTelemetry = async (type, payload) => {
    // Forward interaction payload to Telemetry SDK queue
    trackEvent(type, payload);

    // Save quiz/assessment responses directly to database backend if session is valid
    if (type === 'quiz_answer' && sessionId) {
      try {
        await apiClient.post('/api/v1/assessments/', {
          session_id: sessionId,
          question_id: payload.quizId || 'diagnostic-sprint6-composite',
          exposed_at: new Date(Date.now() - (payload.latencyMs || 2000)).toISOString(),
          answered_at: new Date().toISOString(),
          is_correct: payload.chosenOption === 'B', // Option B is the correct mock answer
          cursor_hesitation_count: 2,
          answer_changed_count: 1
        });
        console.log('[LessonPage] Assessment record saved.');
      } catch (error) {
        console.error('[LessonPage] Failed to save assessment metrics.', error);
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in pb-16">
      
      {/* Page Heading */}
      <div className="space-y-2 text-center sm:text-left border-b border-slate-200/50 dark:border-slate-800/50 pb-5">
        <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight flex items-center justify-center sm:justify-start gap-2.5">
          <BookOpen className="h-8 w-8 text-indigo-500" />
          Telemetry Reading Lab
        </h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          Scroll, pause, and interact with the content below to generate live background telemetry signals.
        </p>
      </div>

      {/* Live tracking signal banner */}
      <div className="bg-gradient-to-r from-indigo-50/50 to-cyan-50/30 dark:from-indigo-950/20 dark:to-cyan-950/10 border border-indigo-150/40 dark:border-indigo-900/40 p-4.5 rounded-2xl flex items-center justify-between">
        <div className="flex items-center space-x-3 text-left">
          <span className="relative flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-cyan-500"></span>
          </span>
          <div className="flex flex-col">
            <span className="text-xs font-bold leading-none text-slate-800 dark:text-slate-200">SDK Active Loop</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 uppercase tracking-wider">Flushing every 5 seconds</span>
          </div>
        </div>
        <div className="text-xs text-indigo-650 dark:text-cyan-400 font-bold bg-white dark:bg-[#0F172A] border border-indigo-100/30 px-3 py-1.5 rounded-xl">
          Buffer Queue: <span className="font-extrabold">{sdk?.eventQueue?.length || 0} events</span>
        </div>
      </div>

      {/* Dynamic Adaptive Lesson Content Renderer */}
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-8 rounded-3xl shadow-sm">
        <AdaptiveLessonRenderer lesson={lesson} trackEvent={handleLessonTelemetry} />
      </div>

    </div>
  );
}
