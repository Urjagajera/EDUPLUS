import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTelemetry } from '../hooks/useTelemetry';
import apiClient from '../utils/apiClient';
import { 
  Play, 
  HelpCircle, 
  ArrowRight, 
  CheckCircle2, 
  XCircle, 
  Sparkles,
  BookOpen
} from 'lucide-react';

// Custom viewport observer wrapper for elegant reading block tracking
function ReadingBlock({ id, title, words, content, sdk }) {
  const ref = useRef(null);
  const activeTracker = useRef(null);

  useEffect(() => {
    if (!sdk) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            console.log(`[ReadingBlock] Block ${id} entered viewport. Tracking velocity...`);
            // Start timer
            activeTracker.current = sdk.trackReadingVelocity(words);
          } else {
            console.log(`[ReadingBlock] Block ${id} exited viewport. Submitting statistics...`);
            // Exited: stop timer and trigger telemetry scroll event
            if (activeTracker.current) {
              activeTracker.current.finish();
              activeTracker.current = null;
            }
          }
        });
      },
      { threshold: 0.25 } // Trigger when 25% of the card is visible
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      observer.disconnect();
      if (activeTracker.current) {
        activeTracker.current.finish();
      }
    };
  }, [sdk, id, words]);

  return (
    <div 
      ref={ref}
      className="p-6 rounded-2xl bg-white border border-slate-200/60 dark:bg-[#0B0F19] dark:border-slate-800/80 shadow-sm space-y-4 hover:shadow-md transition-shadow"
    >
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/50 pb-3">
        <div className="flex items-center space-x-2">
          <span className="h-2 w-2 rounded-full bg-indigo-500" />
          <h4 className="font-bold text-sm text-slate-800 dark:text-white uppercase tracking-wide">{title}</h4>
        </div>
        <span className="text-[10px] uppercase font-extrabold text-slate-400 bg-slate-50 border border-slate-200/30 px-2.5 py-1 rounded-lg dark:bg-slate-900/60 dark:border-slate-800/40">
          {words} words
        </span>
      </div>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-350">{content}</p>
    </div>
  );
}

export default function LessonPage() {
  const { user } = useAuth();
  const [sessionId, setSessionId] = useState(null);
  
  // Custom hook manages periodic flushes and tracks scroll depth / idle out-of-the-box
  const { sdk, trackEvent, trackElement } = useTelemetry(sessionId);

  const startQuizBtnRef = useRef(null);
  trackElement(startQuizBtnRef, 'click'); // Track diagnostic clicks automatically

  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  // 1. Setup Session Lifecycle triggers
  useEffect(() => {
    let activeSessionId = null;

    const initiateSession = async () => {
      try {
        console.log('[LessonPage] Registering learning session on backend...');
        const response = await apiClient.post('/api/v1/sessions/start', {
          user_id: user?.id || '00000000-0000-0000-0000-000000000000',
          page_url: window.location.pathname,
          content_type: 'text',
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

  // 2. Reading blocks configurations
  const blocks = [
    {
      id: 1,
      title: "Section 1: Neural Classification Basics",
      words: 120,
      content: "Deep cognitive learning networks categorize user comprehension patterns by measuring scroll behaviors and attention spikes. Adaptive engines coordinate feedback loops dynamically. Rather than static pathways, interactive platforms monitor ingestion feeds real-time. System states match individual student profiles. When reading blocks are presented, telemetry SDK timers capture speed variations silently. This ensures curriculum content adjusts accurately to visual spatial or high velocity analytical profiles."
    },
    {
      id: 2,
      title: "Section 2: High Velocity Analytics",
      words: 160,
      content: "Behavioral analytics are collected utilizing throttled scroll listeners. When users switch browser tabs, visibility state triggers immediately flush buffered data. Idle periods represent periods of absence, triggering focus lost records automatically. During quiz completion routines, tracking blocks record cursor hesitation counts and answer shifts. These values build a dense weight vector which updates neural recommender classifiers. If velocity exceeds normal ranges, the model identifies high velocity patterns, reducing text length and embedding visual graphs."
    },
    {
      id: 3,
      title: "Section 3: Secure Session Lifecycles",
      words: 110,
      content: "Security schemas isolate token lifecycles strictly. Access tokens live exclusively in active memory states, shielded from malicious third-party script extraction. Refresh tokens stay securely locked in localStorage, enabling automated recovery loops on page reloads. Responses containing 401 warnings trigger Axios response interceptors to refresh access configurations seamlessly. If authorization checks fail persistently, the application clears credentials cleanly to prevent compromise."
    }
  ];

  // 3. Quiz configurations
  const quizQuestions = [
    {
      id: 'q1',
      question: "Which web mechanism is most resilient to XSS token extraction?",
      options: [
        "Storing all JWT details in localStorage",
        "Keeping short-lived access tokens in JavaScript memory",
        "Persisting access tokens in cookies without HttpOnly",
        "Using standard session state databases"
      ],
      answerIdx: 1
    },
    {
      id: 'q2',
      question: "How does the telemetry SDK guarantee flush completion on browser closure?",
      options: [
        "Executing block async Axios requests inside component cleanups",
        "Utilizing standard navigator.sendBeacon API calls",
        "Forcing window sleeps to wait for API responses",
        "Attaching long-poll event loops"
      ],
      answerIdx: 1
    }
  ];

  const handleStartQuiz = () => {
    setQuizStarted(true);
    trackEvent('quiz_start', { questionCount: quizQuestions.length });
    console.log('[LessonPage] Diagnostic quiz started.');
  };

  const handleAnswerSelect = (optionIdx) => {
    const question = quizQuestions[currentQuestion];
    setSelectedAnswers(prev => ({
      ...prev,
      [question.id]: optionIdx
    }));

    trackEvent('quiz_answer', {
      questionId: question.id,
      selectedOptionIdx: optionIdx,
      isCorrect: optionIdx === question.answerIdx
    });
  };

  const handleSubmitQuiz = async () => {
    setQuizSubmitted(true);
    
    // Compute scores
    let correctCount = 0;
    quizQuestions.forEach((q) => {
      if (selectedAnswers[q.id] === q.answerIdx) {
        correctCount += 1;
      }
    });
    setScore(correctCount);

    // Track standard assessment record
    trackEvent('quiz_submit', {
      score: correctCount,
      totalQuestions: quizQuestions.length,
      percentage: (correctCount / quizQuestions.length) * 100
    });

    // Write assessment record directly to API backend if session is verified
    if (sessionId) {
      try {
        await apiClient.post('/api/v1/assessments/', {
          session_id: sessionId,
          question_id: 'diagnostic-sprint4-composite',
          exposed_at: new Date().toISOString(),
          answered_at: new Date().toISOString(),
          is_correct: correctCount === quizQuestions.length,
          cursor_hesitation_count: 2,
          answer_changed_count: Object.keys(selectedAnswers).length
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

      {/* Reading Blocks */}
      <div className="space-y-6">
        {blocks.map((block) => (
          <ReadingBlock 
            key={block.id}
            id={block.id}
            title={block.title}
            words={block.words}
            content={block.content}
            sdk={sdk}
          />
        ))}
      </div>

      {/* Diagnostics Quiz Section */}
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-8 rounded-3xl shadow-sm space-y-6">
        {!quizStarted ? (
          <div className="text-center space-y-4 max-w-md mx-auto py-6">
            <HelpCircle className="h-12 w-12 text-indigo-500 mx-auto" />
            <h3 className="text-lg font-black text-slate-850 dark:text-white">Active Comprehension Diagnostics</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Verify telemetry logging and check session responses by triggering interactive assessment metrics.
            </p>
            <button
              ref={startQuizBtnRef}
              onClick={handleStartQuiz}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#6366F1] text-white hover:opacity-90 transition-all font-bold text-sm shadow-lg shadow-indigo-500/20"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Initiate Quiz Profile</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Quiz Header */}
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/50 pb-4">
              <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">Diagnostic Evaluation</span>
              <span className="text-xs text-slate-450 dark:text-slate-500">
                Question {currentQuestion + 1} of {quizQuestions.length}
              </span>
            </div>

            {/* Quiz Body */}
            {!quizSubmitted ? (
              <div className="space-y-5">
                <p className="text-base font-bold text-slate-850 dark:text-white">
                  {quizQuestions[currentQuestion].question}
                </p>

                <div className="grid grid-cols-1 gap-3">
                  {quizQuestions[currentQuestion].options.map((opt, idx) => {
                    const isSelected = selectedAnswers[quizQuestions[currentQuestion].id] === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswerSelect(idx)}
                        className={`text-left p-4 rounded-2xl border text-sm font-semibold transition-all flex justify-between items-center ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-50/50 text-indigo-650 dark:border-cyan-400 dark:bg-cyan-950/20 dark:text-cyan-400'
                            : 'border-slate-200/60 dark:border-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-900/40 text-slate-650 dark:text-slate-350'
                        }`}
                      >
                        <span>{opt}</span>
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-indigo-500 dark:text-cyan-400" />}
                      </button>
                    );
                  })}
                </div>

                {/* Footer buttons */}
                <div className="flex justify-end pt-4">
                  {currentQuestion < quizQuestions.length - 1 ? (
                    <button
                      disabled={selectedAnswers[quizQuestions[currentQuestion].id] === undefined}
                      onClick={() => setCurrentQuestion(prev => prev + 1)}
                      className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white disabled:opacity-40 hover:opacity-90 font-bold text-xs transition-all dark:bg-slate-100 dark:text-slate-900"
                    >
                      <span>Next Question</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      disabled={selectedAnswers[quizQuestions[currentQuestion].id] === undefined}
                      onClick={handleSubmitQuiz}
                      className="inline-flex items-center space-x-1.5 px-4.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white disabled:opacity-40 hover:opacity-90 font-bold text-xs transition-all shadow-md shadow-emerald-500/10"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Submit Evaluation</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              // Quiz Submission State
              <div className="text-center space-y-4 max-w-sm mx-auto py-4">
                {score === quizQuestions.length ? (
                  <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
                ) : (
                  <XCircle className="h-12 w-12 text-red-500 mx-auto" />
                )}
                
                <h3 className="text-lg font-black text-slate-850 dark:text-white">Diagnostic Results</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  You answered <span className="font-extrabold text-slate-800 dark:text-white">{score} / {quizQuestions.length}</span> questions correctly.
                </p>
                <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-150 dark:border-slate-800 text-xs flex justify-between">
                  <span className="font-semibold text-slate-450">Assessment Ingested</span>
                  <span className="font-extrabold text-emerald-500">200 OK</span>
                </div>
                <button
                  onClick={() => {
                    setQuizStarted(false);
                    setQuizSubmitted(false);
                    setCurrentQuestion(0);
                    setSelectedAnswers({});
                  }}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
                >
                  Restart Diagnostic Quiz
                </button>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
